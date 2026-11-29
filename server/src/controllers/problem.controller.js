import mongoose from 'mongoose';
import { z } from 'zod';
import { Draft } from '../models/Draft.js';
import { Problem } from '../models/Problem.js';
import { ProblemProgress } from '../models/ProblemProgress.js';
import { getDailyProblem } from '../services/daily.js';
import { idsByStatus, loadProblemStates } from '../services/progress.js';
import { COMPANIES, DIFFICULTIES, DSA_TOPICS, XP_RULES } from '../utils/constants.js';
import { msUntilNextDay } from '../utils/dates.js';
import { notFound } from '../utils/httpError.js';

export const SOLUTION_UNLOCK_ATTEMPTS = 3;

const SORTS = {
  default: { order: 1, _id: 1 },
  title: { title: 1, _id: 1 },
  'difficulty-asc': { diffRank: 1, order: 1, _id: 1 },
  'difficulty-desc': { diffRank: -1, order: 1, _id: 1 },
  'acceptance-desc': { acceptance: -1, order: 1, _id: 1 },
  'acceptance-asc': { acceptance: 1, order: 1, _id: 1 },
  popular: { 'stats.solvers': -1, 'stats.submissions': -1, order: 1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
  relevance: { prefixRank: 1, order: 1, _id: 1 },
};

const optionalEnum = (values) =>
  z.preprocess((v) => (v === '' || v === 'all' ? undefined : v), z.enum(values).optional());

export const listQuerySchema = z.object({
  search: z.string().trim().max(80).optional().default(''),
  topic: optionalEnum(DSA_TOPICS),
  difficulty: optionalEnum(DIFFICULTIES),
  company: optionalEnum(COMPANIES),
  status: optionalEnum(['solved', 'attempted', 'todo', 'needs-retry']),
  sort: z.preprocess((v) => (v === '' ? undefined : v), z.enum(Object.keys(SORTS)).default('default')),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const slugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{1,100}$/, 'Invalid problem slug.'),
});

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function acceptanceRate(stats) {
  const submissions = stats?.submissions || 0;
  return submissions ? Math.round(((stats.accepted || 0) / submissions) * 1000) / 10 : null;
}

export function serializeProblemSummary(p, state, dailyId) {
  return {
    id: String(p._id),
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty,
    topics: p.topic || [],
    companyTags: p.companyTags || [],
    acceptance: acceptanceRate(p.stats),
    solvers: p.stats?.solvers || 0,
    submissions: p.stats?.submissions || 0,
    order: p.order,
    status: state?.status || 'todo',
    attempts: state?.attempts || 0,
    isDaily: Boolean(dailyId) && dailyId === String(p._id),
  };
}

export async function listProblems(req, res) {
  const { search, topic, difficulty, company, status, sort, page, limit } = req.valid.query;
  const match = { type: 'dsa', isPublished: true };
  if (topic) match.topic = topic;
  if (difficulty) match.difficulty = difficulty;
  if (company) match.companyTags = company;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    match.$or = [{ title: rx }, { topic: rx }, { companyTags: rx }, { slug: rx }];
  }

  const states = await loadProblemStates(req.user);
  if (status) {
    if (!req.user) {
      // Guests have not attempted anything yet.
      if (status !== 'todo') return res.json({ items: [], total: 0, page, pages: 0, limit });
    } else {
      const groups = idsByStatus(states);
      // Aggregation pipelines do not cast strings, so convert ids explicitly.
      const toIds = (list) => list.map((id) => new mongoose.Types.ObjectId(id));
      if (status === 'solved') match._id = { $in: toIds(groups.solved) };
      if (status === 'needs-retry') match._id = { $in: toIds(groups['needs-retry']) };
      if (status === 'attempted') match._id = { $in: toIds([...groups.attempted, ...groups['needs-retry']]) };
      if (status === 'todo') match._id = { $nin: toIds([...states.keys()].filter((id) => states.get(id).status !== 'todo')) };
    }
  }

  const effectiveSort = sort === 'relevance' && !search ? 'popular' : sort;
  const pipeline = [
    { $match: match },
    {
      $addFields: {
        acceptance: {
          $cond: [{ $gt: ['$stats.submissions', 0] }, { $divide: ['$stats.accepted', '$stats.submissions'] }, -1],
        },
        diffRank: { $indexOfArray: [DIFFICULTIES, '$difficulty'] },
        ...(search
          ? {
              prefixRank: {
                $cond: [{ $regexMatch: { input: '$title', regex: `^${escapeRegex(search)}`, options: 'i' } }, 0, 1],
              },
            }
          : {}),
      },
    },
    { $sort: SORTS[effectiveSort] },
    {
      $facet: {
        items: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $project: { slug: 1, title: 1, difficulty: 1, topic: 1, companyTags: 1, stats: 1, order: 1 } },
        ],
        total: [{ $count: 'n' }],
      },
    },
  ];

  const [result] = await Problem.aggregate(pipeline);
  const { problem: daily } = await getDailyProblem();
  const dailyId = daily ? String(daily._id) : null;
  const total = result.total[0]?.n || 0;
  res.json({
    items: result.items.map((p) => serializeProblemSummary(p, states.get(String(p._id)), dailyId)),
    total,
    page,
    pages: Math.ceil(total / limit),
    limit,
  });
}

/** Totals per topic / difficulty / company plus the user's progress in each. */
export async function getProblemSummary(req, res) {
  const problems = await Problem.find({ type: 'dsa', isPublished: true }).select('_id difficulty topic companyTags').lean();
  const states = await loadProblemStates(req.user);

  const byTopic = Object.fromEntries(DSA_TOPICS.map((t) => [t, { topic: t, total: 0, solved: 0, attempted: 0 }]));
  const byDifficulty = Object.fromEntries(DIFFICULTIES.map((d) => [d, { difficulty: d, total: 0, solved: 0 }]));
  const companies = new Map();
  const counts = { solved: 0, attempted: 0, needsRetry: 0 };

  for (const p of problems) {
    const status = states.get(String(p._id))?.status || 'todo';
    const solved = status === 'solved';
    if (solved) counts.solved += 1;
    if (status === 'attempted') counts.attempted += 1;
    if (status === 'needs-retry') counts.needsRetry += 1;
    byDifficulty[p.difficulty].total += 1;
    if (solved) byDifficulty[p.difficulty].solved += 1;
    for (const t of p.topic || []) {
      if (!byTopic[t]) continue;
      byTopic[t].total += 1;
      if (solved) byTopic[t].solved += 1;
      else if (status !== 'todo') byTopic[t].attempted += 1;
    }
    for (const c of p.companyTags || []) companies.set(c, (companies.get(c) || 0) + 1);
  }

  res.json({
    total: problems.length,
    ...counts,
    todo: problems.length - counts.solved - counts.attempted - counts.needsRetry,
    byTopic: Object.values(byTopic),
    byDifficulty: Object.values(byDifficulty),
    companies: COMPANIES.filter((c) => companies.has(c)).map((name) => ({ name, count: companies.get(name) })),
  });
}

export async function getDailyChallenge(req, res) {
  const { key, problem } = await getDailyProblem();
  if (!problem) return res.json({ daily: null });
  const states = await loadProblemStates(req.user);
  res.json({
    daily: {
      date: key,
      problem: serializeProblemSummary(problem, states.get(String(problem._id)), String(problem._id)),
      completedToday: Boolean(req.user?.dailyChallengesSolved?.includes(key)),
      bonusXp: XP_RULES.dailyChallenge,
      resetsInMs: msUntilNextDay(),
    },
  });
}

function visibleTests(problem) {
  return (problem.testCases || [])
    .filter((t) => !t.isHidden)
    .map((t, i) => ({ id: String(t._id), label: t.label || `Example ${i + 1}`, input: t.input, expected: t.expected }));
}

export async function getProblem(req, res) {
  const { slug } = req.valid.params;
  const isAdmin = req.user?.role === 'admin';
  const problem = await Problem.findOne({ slug, type: 'dsa' }).lean();
  if (!problem || (!problem.isPublished && !isAdmin)) throw notFound('Problem not found.');

  let progress = null;
  let drafts = [];
  let retryItem = null;
  if (req.user) {
    [progress, drafts] = await Promise.all([
      ProblemProgress.findOneAndUpdate(
        { userId: req.user._id, problemId: problem._id },
        { $setOnInsert: { firstOpenedAt: new Date() } },
        { upsert: true, returnDocument: 'after', lean: true },
      ),
      Draft.find({ userId: req.user._id, problemId: problem._id }).select('language code updatedAt').sort({ updatedAt: -1 }).lean(),
    ]);
    retryItem = req.user.retryQueue.find((i) => i.kind === 'dsa' && String(i.problemId) === String(problem._id)) || null;
  }

  const attempts = progress?.attempts || 0;
  const solved = Boolean(progress?.solvedAt);
  const unlocked = isAdmin || solved || attempts >= SOLUTION_UNLOCK_ATTEMPTS;

  const [prev, next, dailyInfo] = await Promise.all([
    Problem.findOne({ type: 'dsa', isPublished: true, order: { $lt: problem.order } }).sort({ order: -1 }).select('slug title').lean(),
    Problem.findOne({ type: 'dsa', isPublished: true, order: { $gt: problem.order } }).sort({ order: 1 }).select('slug title').lean(),
    getDailyProblem(),
  ]);
  const testCases = problem.testCases || [];

  let status = 'todo';
  if (solved) status = 'solved';
  else if (retryItem) status = 'needs-retry';
  else if (attempts > 0 || progress?.runs > 0) status = 'attempted';

  res.json({
    problem: {
      id: String(problem._id),
      slug: problem.slug,
      title: problem.title,
      difficulty: problem.difficulty,
      topics: problem.topic || [],
      companyTags: problem.companyTags || [],
      description: problem.description,
      constraints: problem.constraints,
      examples: problem.examples || [],
      sampleTests: visibleTests(problem),
      hiddenTestCount: testCases.filter((t) => t.isHidden).length,
      totalTestCount: testCases.length,
      signature: problem.signature,
      compareMode: problem.compareMode,
      starterCode: Object.fromEntries(Object.entries(problem.starterCode || {})),
      hints: problem.hints || [],
      timeLimit: problem.timeLimit,
      acceptance: acceptanceRate(problem.stats),
      stats: problem.stats,
      isPublished: problem.isPublished,
      isDaily: dailyInfo.problem ? String(dailyInfo.problem._id) === String(problem._id) : false,
      solutionUnlocked: unlocked,
      solution: unlocked ? problem.solution : null,
      solutionCode: unlocked ? Object.fromEntries(Object.entries(problem.solutionCode || {})) : null,
      unlockAfterAttempts: SOLUTION_UNLOCK_ATTEMPTS,
      prev: prev ? { slug: prev.slug, title: prev.title } : null,
      next: next ? { slug: next.slug, title: next.title } : null,
    },
    progress: req.user
      ? {
          status,
          attempts,
          failedAttempts: progress?.failedAttempts || 0,
          solved,
          solvedAt: progress?.solvedAt || null,
          lastVerdict: progress?.lastVerdict || null,
          firstOpenedAt: progress?.firstOpenedAt || null,
          retry: retryItem
            ? { nextRetryDate: retryItem.nextRetryDate, stage: retryItem.stage, failCount: retryItem.failCount }
            : null,
        }
      : null,
    drafts: Object.fromEntries(drafts.map((d) => [d.language, d.code])),
    lastLanguage: drafts[0]?.language || null,
  });
}
