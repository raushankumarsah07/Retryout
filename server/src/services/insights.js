import { Activity } from '../models/Activity.js';
import { AptitudeAttempt } from '../models/AptitudeAttempt.js';
import { AptitudeQuestion } from '../models/AptitudeQuestion.js';
import { Problem } from '../models/Problem.js';
import { ProblemProgress } from '../models/ProblemProgress.js';
import { Submission } from '../models/Submission.js';
import { getDailyProblem } from './daily.js';
import { serializeProblemSummary } from '../controllers/problem.controller.js';
import { loadProblemStates } from './progress.js';
import { serializeRetryItem } from './gamification.js';
import { APTITUDE_TOPICS, DSA_TOPICS, XP_RULES } from '../utils/constants.js';
import { lastNDayKeys, msUntilNextDay } from '../utils/dates.js';

const HEATMAP_DAYS = 371;

export async function heatmapFor(userId, days = HEATMAP_DAYS) {
  const keys = lastNDayKeys(days);
  const rows = await Activity.find({ userId, date: { $gte: keys[0] } }).select('date count xp').lean();
  const byDate = new Map(rows.map((r) => [r.date, r]));
  return keys.map((date) => ({
    date,
    count: byDate.get(date)?.count || 0,
    xp: byDate.get(date)?.xp || 0,
  }));
}

async function failureInsights(userId) {
  const [progress, attempts] = await Promise.all([
    ProblemProgress.find({ userId, failedAttempts: { $gt: 0 } }).select('problemId failedAttempts solvedAt').lean(),
    AptitudeAttempt.aggregate([
      { $match: { userId } },
      { $group: { _id: '$topic', fails: { $sum: { $cond: ['$isCorrect', 0, 1] } }, total: { $sum: 1 } } },
    ]),
  ]);

  const problems = progress.length
    ? await Problem.find({ _id: { $in: progress.map((p) => p.problemId) } })
        .select('topic')
        .lean()
    : [];
  const topicOf = new Map(problems.map((p) => [String(p._id), p.topic || []]));

  const coding = Object.fromEntries(DSA_TOPICS.map((topic) => [topic, { topic, track: 'dsa', fails: 0, solvedAfterFail: 0 }]));
  for (const row of progress) {
    for (const topic of topicOf.get(String(row.problemId)) || []) {
      if (!coding[topic]) continue;
      coding[topic].fails += row.failedAttempts || 0;
      if (row.solvedAt) coding[topic].solvedAfterFail += 1;
    }
  }

  const quantMap = Object.fromEntries(APTITUDE_TOPICS.map((topic) => [topic, { topic, track: 'aptitude', fails: 0, attempts: 0 }]));
  for (const row of attempts) {
    if (!quantMap[row._id]) continue;
    quantMap[row._id].fails = row.fails || 0;
    quantMap[row._id].attempts = row.total || 0;
  }

  const topics = [...Object.values(coding), ...Object.values(quantMap)]
    .filter((row) => row.fails > 0)
    .sort((a, b) => b.fails - a.fails);

  return { topics, weakest: topics[0] || null };
}

async function topicProgress(user) {
  const states = await loadProblemStates(user);
  const problems = await Problem.find({ type: 'dsa', isPublished: true }).select('topic').lean();
  const totals = Object.fromEntries(DSA_TOPICS.map((topic) => [topic, { topic, total: 0, solved: 0 }]));
  for (const problem of problems) {
    const solved = states.get(String(problem._id))?.status === 'solved';
    for (const topic of problem.topic || []) {
      if (!totals[topic]) continue;
      totals[topic].total += 1;
      if (solved) totals[topic].solved += 1;
    }
  }
  return Object.values(totals);
}

export async function hydrateRetryQueue(user) {
  const items = user.retryQueue || [];
  const problemIds = items.filter((i) => i.kind === 'dsa' && i.problemId).map((i) => i.problemId);
  const questionIds = items.filter((i) => i.kind === 'aptitude' && i.questionId).map((i) => i.questionId);
  const [problems, questions] = await Promise.all([
    problemIds.length ? Problem.find({ _id: { $in: problemIds } }).select('slug title difficulty topic').lean() : [],
    questionIds.length ? AptitudeQuestion.find({ _id: { $in: questionIds } }).select('question topic difficulty').lean() : [],
  ]);
  const problemMap = new Map(problems.map((p) => [String(p._id), p]));
  const questionMap = new Map(questions.map((q) => [String(q._id), q]));
  const now = Date.now();

  return items
    .map((item) => {
      const base = serializeRetryItem(item);
      const due = new Date(item.nextRetryDate).getTime() <= now;
      if (item.kind === 'dsa') {
        const problem = problemMap.get(String(item.problemId));
        if (!problem) return null;
        return {
          ...base,
          title: problem.title,
          difficulty: problem.difficulty,
          topics: problem.topic || [],
          href: `/problems/${problem.slug}`,
          due,
        };
      }
      const question = questionMap.get(String(item.questionId));
      if (!question) return null;
      return {
        ...base,
        title: question.question.slice(0, 140),
        difficulty: question.difficulty,
        topics: [question.topic],
        href: `/aptitude/practice?topic=${encodeURIComponent(question.topic)}`,
        due,
      };
    })
    .filter(Boolean)
    .sort((a, b) => Number(b.due) - Number(a.due) || new Date(a.nextRetryDate) - new Date(b.nextRetryDate));
}

async function recommendedProblems(user) {
  const states = await loadProblemStates(user);
  const solved = [...states.entries()].filter(([, s]) => s.status === 'solved').map(([id]) => id);
  const due = new Set(
    (user.retryQueue || [])
      .filter((item) => item.kind === 'dsa' && item.problemId && new Date(item.nextRetryDate) <= new Date())
      .map((item) => String(item.problemId)),
  );
  const problems = await Problem.find({ type: 'dsa', isPublished: true, _id: { $nin: solved } })
    .select('slug title difficulty topic companyTags stats order')
    .sort({ order: 1 })
    .limit(40)
    .lean();
  const ranked = problems
    .map((problem) => ({ problem, priority: due.has(String(problem._id)) ? 0 : problem.difficulty === 'Easy' ? 1 : 2 }))
    .sort((a, b) => a.priority - b.priority || a.problem.order - b.problem.order)
    .slice(0, 4);
  return ranked.map(({ problem }) => serializeProblemSummary(problem, states.get(String(problem._id))));
}

async function recentSubmissions(userId) {
  const rows = await Submission.find({ userId })
    .sort({ createdAt: -1 })
    .limit(6)
    .populate('problemId', 'slug title difficulty')
    .lean();
  return rows
    .filter((row) => row.problemId)
    .map((row) => ({
      id: String(row._id),
      verdict: row.verdict,
      language: row.language,
      attemptNumber: row.attemptNumber,
      runtime: row.runtime,
      createdAt: row.createdAt,
      problem: {
        slug: row.problemId.slug,
        title: row.problemId.title,
        difficulty: row.problemId.difficulty,
      },
    }));
}

export async function buildDashboard(user) {
  const [{ key, problem }, states] = await Promise.all([getDailyProblem(), loadProblemStates(user)]);
  const [queue, heatmap, insights, topics, recommended, recent] = await Promise.all([
    hydrateRetryQueue(user),
    heatmapFor(user._id),
    failureInsights(user._id),
    topicProgress(user),
    recommendedProblems(user),
    recentSubmissions(user._id),
  ]);

  const judged = (user.stats?.submissions || 0) + (user.stats?.aptitudeAttempts || 0);
  const correct = (user.stats?.accepted || 0) + (user.stats?.aptitudeCorrect || 0);

  return {
    accuracy: judged ? Math.round((correct / judged) * 1000) / 10 : 0,
    judged,
    daily: problem
      ? {
          date: key,
          problem: serializeProblemSummary(problem, states.get(String(problem._id)), String(problem._id)),
          completedToday: Boolean(user.dailyChallengesSolved?.includes(key)),
          bonusXp: XP_RULES.dailyChallenge,
          resetsInMs: msUntilNextDay(),
        }
      : null,
    retryQueue: queue,
    dueCount: queue.filter((item) => item.due).length,
    heatmap,
    insights,
    topics,
    recommended,
    recent,
  };
}
