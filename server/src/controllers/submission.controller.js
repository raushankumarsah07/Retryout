import mongoose from 'mongoose';
import { z } from 'zod';
import { Draft } from '../models/Draft.js';
import { Problem } from '../models/Problem.js';
import { ProblemProgress } from '../models/ProblemProgress.js';
import { Submission } from '../models/Submission.js';
import { User } from '../models/User.js';
import { parseInput, validateArgs } from '../services/codegen/index.js';
import { toClientResult } from '../services/judge/evaluate.js';
import { runTests } from '../services/judge/runner.js';
import { recordSubmission, serializeProgress, serializeSubmission } from '../services/submissions.js';
import { LANGUAGE_IDS } from '../utils/constants.js';
import { HttpError, badRequest, notFound } from '../utils/httpError.js';
import { serializeUser } from '../utils/serializers.js';

export const MAX_CODE_LENGTH = 65536;
const CUSTOM_INPUT_LIMITS = { maxLength: 2000, maxString: 2000, maxCells: 20000 };

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Unknown problem.')
  .max(80);
const codeField = z
  .string()
  .max(MAX_CODE_LENGTH, 'Your code is longer than 64 KB. Trim it down and retry.')
  .refine((s) => s.trim().length > 0, 'Write some code first.');

export const runBodySchema = z.object({
  slug: slugField,
  language: z.enum(LANGUAGE_IDS, { message: 'Pick a supported language.' }),
  code: codeField,
  customInput: z.string().max(20000, 'Custom input is too large.').optional(),
});

export const submitBodySchema = runBodySchema.omit({ customInput: true });

export const draftBodySchema = z.object({
  language: z.enum(LANGUAGE_IDS, { message: 'Pick a supported language.' }),
  code: z.string().max(MAX_CODE_LENGTH, 'Your code is longer than 64 KB.'),
});

export const listSubmissionsSchema = z.object({
  problem: slugField.optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const submissionIdSchema = z.object({
  id: z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid submission id.'),
});

// One judge call at a time per user: stops double clicks and keeps the free judge quota safe.
const inFlight = new Set();
async function withUserLock(key, message, fn) {
  if (inFlight.has(key)) throw new HttpError(429, message);
  inFlight.add(key);
  try {
    return await fn();
  } finally {
    inFlight.delete(key);
  }
}

async function loadProblem(slug, user) {
  const problem = await Problem.findOne({ slug, type: 'dsa' }).lean();
  if (!problem || (!problem.isPublished && user?.role !== 'admin')) throw notFound('Problem not found.');
  return problem;
}

const saveDraft = (userId, problemId, language, code) =>
  Draft.updateOne({ userId, problemId, language }, { $set: { code } }, { upsert: true });

function parseCustomInput(problem, raw) {
  if (raw == null || !raw.trim()) return null;
  let args;
  try {
    args = parseInput(problem.signature, raw);
  } catch (err) {
    throw badRequest(`Custom input: ${err.message}.`);
  }
  const argError = validateArgs(problem.signature, args, CUSTOM_INPUT_LIMITS);
  if (argError) throw badRequest(`Custom input: ${argError}.`);
  return { input: raw.trim(), args, isHidden: false, label: 'Custom input' };
}

/** POST /api/submissions/run: sample tests (+ optional custom input). Never counts as an attempt. */
export async function runCode(req, res) {
  const { slug, language, code, customInput } = req.valid.body;
  const problem = await loadProblem(slug, req.user);
  const custom = parseCustomInput(problem, customInput);

  const tests = (problem.testCases || [])
    .filter((t) => !t.isHidden)
    .map((t, i) => ({ input: t.input, expected: t.expected, isHidden: false, label: t.label || `Example ${i + 1}` }));
  if (custom) tests.push(custom);
  if (!tests.length) throw badRequest('This problem has no sample tests. Use Submit instead.');

  const evaluation = await withUserLock(`run:${req.user._id}`, 'Your last run is still being judged. One moment!', () =>
    runTests({
      judge: req.app.locals.judge,
      language,
      code,
      signature: problem.signature,
      compareMode: problem.compareMode,
      tests,
      timeLimit: problem.timeLimit,
    }),
  );

  await Promise.all([
    ProblemProgress.updateOne(
      { userId: req.user._id, problemId: problem._id },
      { $inc: { runs: 1 }, $setOnInsert: { firstOpenedAt: new Date() } },
      { upsert: true },
    ),
    saveDraft(req.user._id, problem._id, language, code),
  ]);

  res.json({ mode: 'run', judge: req.app.locals.judge.name, result: toClientResult(evaluation) });
}

/** POST /api/submissions/submit: every test (hidden ones too). Counts as an attempt. */
export async function submitCode(req, res) {
  const { slug, language, code } = req.valid.body;
  const problem = await loadProblem(slug, req.user);
  const tests = (problem.testCases || []).map((t, i) => ({
    input: t.input,
    expected: t.expected,
    isHidden: t.isHidden,
    label: t.label || (t.isHidden ? `Hidden test ${i + 1}` : `Example ${i + 1}`),
  }));
  if (!tests.length) throw badRequest('This problem has no test cases yet.');

  const outcome = await withUserLock(`submit:${req.user._id}`, 'Your last submission is still being judged. One moment!', async () => {
    const evaluation = await runTests({
      judge: req.app.locals.judge,
      language,
      code,
      signature: problem.signature,
      compareMode: problem.compareMode,
      tests,
      timeLimit: problem.timeLimit,
    });
    await saveDraft(req.user._id, problem._id, language, code);
    if (evaluation.verdict === 'Internal Error') return { evaluation, recorded: null };

    // Reload the user so XP/streak changes made while the judge was busy are not overwritten.
    const user = await User.findById(req.user._id);
    const recorded = await recordSubmission({ user, problem, language, code, evaluation });
    return { evaluation, recorded, user };
  });

  const { evaluation, recorded, user } = outcome;
  if (!recorded) {
    return res.json({
      mode: 'submit',
      counted: false,
      judge: req.app.locals.judge.name,
      result: toClientResult(evaluation),
      message: 'The code runner had a hiccup, so this attempt was not counted. Please submit again.',
    });
  }

  res.json({
    mode: 'submit',
    counted: true,
    judge: req.app.locals.judge.name,
    result: toClientResult(evaluation),
    submission: serializeSubmission(recorded.submission),
    progress: serializeProgress(recorded.progress, user),
    rewards: recorded.rewards,
    retry: recorded.retry,
    clearedRetry: recorded.clearedRetry,
    firstSolve: recorded.firstSolve,
    comeback: recorded.comeback,
    user: serializeUser(user, { includePrivate: true }),
  });
}

/** GET /api/submissions?problem=slug: the signed-in user's own submissions. */
export async function listSubmissions(req, res) {
  const { problem: slug, page, limit } = req.valid.query;
  const filter = { userId: req.user._id };
  if (slug) {
    const problem = await Problem.findOne({ slug }).select('_id').lean();
    if (!problem) throw notFound('Problem not found.');
    filter.problemId = problem._id;
  }
  const [items, total] = await Promise.all([
    Submission.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-code -failedTest -errorMessage')
      .populate('problemId', 'slug title difficulty')
      .lean(),
    Submission.countDocuments(filter),
  ]);
  res.json({
    items: items.map((s) => serializeSubmission(s)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
}

/** GET /api/submissions/:id: one of your own submissions, including the code. */
export async function getSubmission(req, res) {
  const submission = await Submission.findById(req.valid.params.id).populate('problemId', 'slug title difficulty').lean();
  const isOwner = submission && String(submission.userId) === String(req.user._id);
  if (!submission || (!isOwner && req.user.role !== 'admin')) throw notFound('Submission not found.');
  res.json({ submission: serializeSubmission(submission, { withCode: true }) });
}

/** PUT /api/problems/:slug/draft: editor auto-save. */
export async function saveProblemDraft(req, res) {
  const { slug } = req.valid.params;
  const { language, code } = req.valid.body;
  const problem = await loadProblem(slug, req.user);
  await saveDraft(req.user._id, problem._id, language, code);
  res.json({ ok: true, savedAt: new Date().toISOString() });
}
