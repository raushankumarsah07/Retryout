import mongoose from 'mongoose';
import { z } from 'zod';
import { AptitudeAttempt } from '../models/AptitudeAttempt.js';
import { AptitudeQuestion } from '../models/AptitudeQuestion.js';
import { AptitudeTest } from '../models/AptitudeTest.js';
import { User } from '../models/User.js';
import {
  applyAnswer,
  aptitudeRetryItem,
  aptitudeStatus,
  attemptCounts,
  checkRetryBadges,
  gradeAnswer,
  pickTestQuestions,
  testDurationSec,
} from '../services/aptitude.js';
import { serializeRetryItem, startRewards } from '../services/gamification.js';
import { APTITUDE_TOPICS, DIFFICULTIES, XP_RULES } from '../utils/constants.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/httpError.js';
import { serializeUser } from '../utils/serializers.js';
import { withUserLock } from '../utils/userLock.js';

export const TEST_SIZES = [10, 20];
// Slack for network latency after the countdown reaches zero.
export const TEST_GRACE_MS = 30 * 1000;
// Never send answers or explanations with a question unless the student has earned them.
const PUBLIC_PROJECTION = '-correctAnswer -explanation -shortcut -seedKey';

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const objectId = (label) => z.string().refine((v) => mongoose.isValidObjectId(v), `Invalid ${label} id.`);
const optionalEnum = (values) =>
  z.preprocess((v) => (v === '' || v === 'all' ? undefined : v), z.enum(values).optional());
const seconds = z.coerce.number().min(0).max(24 * 3600).default(0);
const answerText = z.string().max(120, 'That answer is too long.');

export const questionIdSchema = z.object({ id: objectId('question') });
export const testIdSchema = z.object({ id: objectId('test') });

export const listQuestionsSchema = z.object({
  topic: optionalEnum(APTITUDE_TOPICS),
  difficulty: optionalEnum(DIFFICULTIES),
  status: optionalEnum(['todo', 'attempted', 'solved', 'needs-retry']),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const answerBodySchema = z.object({
  answer: answerText.refine((s) => s.trim().length > 0, 'Pick or type an answer first.'),
  timeTaken: seconds,
});

export const createTestSchema = z.object({
  size: z.coerce.number().int().refine((n) => TEST_SIZES.includes(n), 'A test has 10 or 20 questions.'),
  topics: z.array(z.enum(APTITUDE_TOPICS, { message: 'Unknown topic.' })).max(APTITUDE_TOPICS.length).default([]),
});

export const testAnswersSchema = z.object({
  answers: z
    .array(z.object({ questionId: objectId('question'), answer: answerText.default(''), timeTaken: seconds }))
    .max(60)
    .default([]),
});

// ---------------------------------------------------------------------------
// Serializers
// ---------------------------------------------------------------------------

const topicRank = (topic) => {
  const i = APTITUDE_TOPICS.indexOf(topic);
  return i === -1 ? APTITUDE_TOPICS.length : i;
};
const byTopicThenOrder = (a, b) =>
  topicRank(a.topic) - topicRank(b.topic) || (a.order || 0) - (b.order || 0) || String(a._id).localeCompare(String(b._id));

function retryInfo(item, now = new Date()) {
  if (!item) return null;
  return { ...serializeRetryItem(item), due: now >= new Date(item.nextRetryDate) };
}

const accuracyOf = (correct, attempts) => (attempts ? Math.round((correct / attempts) * 100) : null);

function publicQuestion(q, { user, attempts = new Map() } = {}) {
  return {
    id: String(q._id),
    question: q.question,
    type: q.type,
    options: q.type === 'mcq' ? q.options || [] : [],
    topic: q.topic,
    difficulty: q.difficulty,
    timeLimit: q.timeLimit || 60,
    companyTags: q.companyTags || [],
    attempts: q.stats?.attempts || 0,
    accuracy: accuracyOf(q.stats?.correct || 0, q.stats?.attempts || 0),
    status: aptitudeStatus(user, q._id, attempts),
    myAttempts: attempts.get(String(q._id)) || 0,
    retry: retryInfo(aptitudeRetryItem(user, q._id)),
  };
}

const solutionOf = (q) => ({ correctAnswer: q.correctAnswer, explanation: q.explanation, shortcut: q.shortcut || '' });

function testSummary(t) {
  return {
    id: String(t._id),
    status: t.status,
    size: t.size,
    topics: t.topics || [],
    durationSec: t.durationSec,
    startedAt: t.startedAt,
    endsAt: t.endsAt,
    submittedAt: t.submittedAt,
    score: t.score || 0,
    correctCount: t.correctCount || 0,
    timeUsedSec: t.timeUsedSec || 0,
    xpEarned: t.xpEarned || 0,
  };
}

/** Questions of a test in test order (with or without answers). */
async function loadTestQuestions(test, { withSolutions = false } = {}) {
  const docs = await AptitudeQuestion.find({ _id: { $in: test.questions } })
    .select(withSolutions ? '-seedKey' : PUBLIC_PROJECTION)
    .lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  return test.questions.map((id) => byId.get(String(id))).filter(Boolean);
}

async function runnerView(test, now = new Date()) {
  const questions = await loadTestQuestions(test);
  return {
    ...testSummary(test),
    serverNow: now,
    questions: questions.map((q) => ({
      id: String(q._id),
      question: q.question,
      type: q.type,
      options: q.type === 'mcq' ? q.options || [] : [],
      topic: q.topic,
      difficulty: q.difficulty,
      timeLimit: q.timeLimit || 60,
    })),
    answers: (test.answers || []).map((a) => ({ questionId: String(a.questionId), answer: a.answer, timeTaken: a.timeTaken })),
  };
}

async function reportView(test) {
  const questions = await loadTestQuestions(test, { withSolutions: true });
  const answers = new Map((test.answers || []).map((a) => [String(a.questionId), a]));
  const items = questions.map((q) => {
    const a = answers.get(String(q._id));
    const yourAnswer = a?.answer || '';
    return {
      id: String(q._id),
      question: q.question,
      type: q.type,
      options: q.type === 'mcq' ? q.options || [] : [],
      topic: q.topic,
      difficulty: q.difficulty,
      timeLimit: q.timeLimit || 60,
      yourAnswer,
      skipped: !yourAnswer,
      isCorrect: Boolean(a?.isCorrect),
      timeTaken: a?.timeTaken || 0,
      ...solutionOf(q),
    };
  });
  return {
    ...testSummary(test),
    wrongCount: items.filter((i) => !i.skipped && !i.isCorrect).length,
    skippedCount: items.filter((i) => i.skipped).length,
    perTopic: (test.perTopic || []).map((t) => ({
      topic: t.topic,
      total: t.total,
      correct: t.correct,
      accuracy: accuracyOf(t.correct, t.total) ?? 0,
    })),
    questions: items,
  };
}

// ---------------------------------------------------------------------------
// Practice
// ---------------------------------------------------------------------------

/** Topic cards, the student's accuracy per topic, aptitude retry items and recent tests. */
export async function getSummary(req, res) {
  const user = req.user;
  const now = new Date();
  const [questions, attempted, perTopic, tests, activeTest] = await Promise.all([
    AptitudeQuestion.find().select('_id topic difficulty question').lean(),
    attemptCounts(user),
    user
      ? AptitudeAttempt.aggregate([
          { $match: { userId: user._id } },
          { $group: { _id: '$topic', attempts: { $sum: 1 }, correct: { $sum: { $cond: ['$isCorrect', 1, 0] } } } },
        ])
      : [],
    user ? AptitudeTest.find({ userId: user._id, status: 'submitted' }).sort({ submittedAt: -1 }).limit(6).lean() : [],
    user ? AptitudeTest.findOne({ userId: user._id, status: 'in_progress' }).sort({ createdAt: -1 }).lean() : null,
  ]);

  const accuracy = new Map(perTopic.map((t) => [t._id, t]));
  const topics = new Map(
    APTITUDE_TOPICS.map((topic) => {
      const a = accuracy.get(topic);
      return [
        topic,
        {
          topic,
          total: 0,
          solved: 0,
          needsRetry: 0,
          attempted: 0,
          byDifficulty: Object.fromEntries(DIFFICULTIES.map((d) => [d, 0])),
          attempts: a?.attempts || 0,
          correct: a?.correct || 0,
          accuracy: accuracyOf(a?.correct || 0, a?.attempts || 0),
        },
      ];
    }),
  );
  const counts = { solved: 0, needsRetry: 0, attempted: 0 };
  const preview = new Map();
  for (const q of questions) {
    preview.set(String(q._id), q);
    const t = topics.get(q.topic);
    if (!t) continue;
    t.total += 1;
    t.byDifficulty[q.difficulty] = (t.byDifficulty[q.difficulty] || 0) + 1;
    const status = aptitudeStatus(user, q._id, attempted);
    if (status === 'solved') (t.solved += 1), (counts.solved += 1);
    if (status === 'needs-retry') (t.needsRetry += 1), (counts.needsRetry += 1);
    if (status === 'attempted') (t.attempted += 1), (counts.attempted += 1);
  }

  const retryQueue = (user?.retryQueue || [])
    .filter((r) => r.kind === 'aptitude' && preview.has(String(r.questionId)))
    .sort((a, b) => new Date(a.nextRetryDate) - new Date(b.nextRetryDate))
    .map((r) => {
      const q = preview.get(String(r.questionId));
      return { ...retryInfo(r, now), questionId: String(q._id), topic: q.topic, difficulty: q.difficulty, preview: q.question.slice(0, 140) };
    });

  const stats = user?.stats || {};
  res.json({
    total: questions.length,
    ...counts,
    todo: questions.length - counts.solved - counts.needsRetry - counts.attempted,
    attempts: stats.aptitudeAttempts || 0,
    correct: stats.aptitudeCorrect || 0,
    accuracy: accuracyOf(stats.aptitudeCorrect || 0, stats.aptitudeAttempts || 0),
    comebacks: stats.aptitudeComebacks || 0,
    testsTaken: stats.testsTaken || 0,
    bestScore: tests.length ? Math.max(...tests.map((t) => t.score || 0)) : null,
    byTopic: [...topics.values()],
    retryQueue,
    recentTests: tests.map(testSummary),
    // An expired test is graded from its autosaved answers the moment it is opened.
    activeTest: activeTest
      ? { ...testSummary(activeTest), expired: now.getTime() > new Date(activeTest.endsAt).getTime() + TEST_GRACE_MS }
      : null,
    testSizes: TEST_SIZES,
  });
}

export async function listQuestions(req, res) {
  const { topic, difficulty, status, page, limit } = req.valid.query;
  const match = {};
  if (topic) match.topic = topic;
  if (difficulty) match.difficulty = difficulty;

  const [docs, attempts] = await Promise.all([
    AptitudeQuestion.find(match).select(PUBLIC_PROJECTION).lean(),
    attemptCounts(req.user),
  ]);
  let items = docs.sort(byTopicThenOrder).map((q) => publicQuestion(q, { user: req.user, attempts }));
  if (status) items = req.user ? items.filter((q) => q.status === status) : status === 'todo' ? items : [];

  const total = items.length;
  res.json({ items: items.slice((page - 1) * limit, page * limit), total, page, pages: Math.ceil(total / limit), limit });
}

export async function getQuestion(req, res) {
  const q = await AptitudeQuestion.findById(req.valid.params.id).select(PUBLIC_PROJECTION).lean();
  if (!q) throw notFound('Question not found.');
  let mine = null;
  if (req.user) {
    const [attempts, last] = await Promise.all([
      AptitudeAttempt.countDocuments({ userId: req.user._id, questionId: q._id }),
      AptitudeAttempt.findOne({ userId: req.user._id, questionId: q._id }).sort({ createdAt: -1 }).lean(),
    ]);
    mine = { attempts, last: last ? { answer: last.answer, isCorrect: last.isCorrect, at: last.createdAt } : null };
  }
  const attempts = new Map(mine?.attempts ? [[String(q._id), mine.attempts]] : []);
  res.json({ question: publicQuestion(q, { user: req.user, attempts }), mine });
}

/** Practice-mode answer: instant feedback, Retry Queue on a miss, XP and resilience on a comeback. */
export async function answerQuestion(req, res) {
  const { id } = req.valid.params;
  const { answer, timeTaken } = req.valid.body;

  const result = await withUserLock(`aptitude:${req.user._id}`, 'Still checking your last answer. One moment!', async () => {
    const question = await AptitudeQuestion.findById(id).lean();
    if (!question) throw notFound('Question not found.');
    const graded = gradeAnswer(question, answer);
    if (!graded.valid) {
      throw badRequest(question.type === 'numeric' ? 'Type a number, like 42 or 7.5.' : 'Pick one of the options.');
    }

    const now = new Date();
    const user = await User.findById(req.user._id);
    const previous = await AptitudeAttempt.countDocuments({ userId: user._id, questionId: question._id });
    const rewards = startRewards(user, now);
    const outcome = applyAnswer({ user, rewards, question, isCorrect: graded.isCorrect, now });
    checkRetryBadges(user, rewards);
    rewards.active(1);
    const summary = await rewards.commit();

    await Promise.all([
      AptitudeAttempt.create({
        userId: user._id,
        questionId: question._id,
        topic: question.topic,
        answer: graded.answer,
        isCorrect: graded.isCorrect,
        timeTaken: Math.round(timeTaken),
        mode: 'practice',
      }),
      AptitudeQuestion.updateOne(
        { _id: question._id },
        { $inc: { 'stats.attempts': 1, 'stats.correct': graded.isCorrect ? 1 : 0 } },
      ),
    ]);
    return { question, graded, outcome, user, summary, attemptNumber: previous + 1, now };
  });

  const { question, graded, outcome, user, summary, attemptNumber, now } = result;
  res.json({
    isCorrect: graded.isCorrect,
    yourAnswer: graded.answer,
    outcome: outcome.outcome,
    attemptNumber,
    solution: graded.isCorrect ? solutionOf(question) : null,
    retry: retryInfo(outcome.outcome === 'comeback' ? null : outcome.retry, now),
    addedToQueue: Boolean(outcome.added),
    clearedRetry: outcome.cleared ? serializeRetryItem(outcome.cleared) : null,
    status: aptitudeStatus(user, question._id, new Map([[String(question._id), attemptNumber]])),
    rewards: summary,
    user: serializeUser(user, { includePrivate: true }),
  });
}

/** Steps unlock after the first try, so students guess (and learn) before peeking. */
export async function getSolution(req, res) {
  const question = await AptitudeQuestion.findById(req.valid.params.id).lean();
  if (!question) throw notFound('Question not found.');
  const tried = await AptitudeAttempt.exists({ userId: req.user._id, questionId: question._id });
  if (!tried && req.user.role !== 'admin') throw forbidden('Make your best guess first. The steps unlock after one try.');
  res.json({ solution: solutionOf(question) });
}

// ---------------------------------------------------------------------------
// Timed tests
// ---------------------------------------------------------------------------

function cleanAnswers(answers = [], allowedIds) {
  const byId = new Map();
  for (const a of answers) {
    const id = String(a.questionId);
    const answer = String(a.answer || '').trim().slice(0, 120);
    if (!allowedIds.has(id)) continue;
    if (!answer) {
      byId.delete(id);
      continue;
    }
    byId.set(id, { questionId: id, answer, timeTaken: Math.round(Math.max(0, Number(a.timeTaken) || 0)) });
  }
  return [...byId.values()];
}

/**
 * Grade a test exactly once. The status flip to "submitted" is atomic, so a double
 * click or a second tab can never award the rewards twice.
 */
async function finalizeTest(test, userId, submitted, now = new Date()) {
  const late = now.getTime() > new Date(test.endsAt).getTime() + TEST_GRACE_MS;
  const claimed = await AptitudeTest.findOneAndUpdate(
    { _id: test._id, status: 'in_progress' },
    { $set: { status: 'submitted', submittedAt: late ? test.endsAt : now } },
    { returnDocument: 'after' },
  );
  if (!claimed) return { test: await AptitudeTest.findById(test._id), already: true };

  let committed = false;
  try {
    return await gradeClaimedTest(claimed, userId, submitted, now, late, () => {
      committed = true;
    });
  } catch (err) {
    // Nothing was awarded yet, so hand the test back to the student instead of stranding it.
    if (!committed) {
      await AptitudeTest.updateOne({ _id: claimed._id, status: 'submitted' }, { $set: { status: 'in_progress', submittedAt: null } });
    }
    throw err;
  }
}

async function gradeClaimedTest(claimed, userId, submitted, now, late, onCommit) {
  // After the deadline only answers saved while the clock was running count.
  const given = new Map((claimed.answers || []).map((a) => [String(a.questionId), a]));
  if (!late) for (const a of submitted || []) given.set(String(a.questionId), a);

  const [questions, user] = await Promise.all([loadTestQuestions(claimed, { withSolutions: true }), User.findById(userId)]);
  const rewards = startRewards(user, now);
  const perTopic = new Map();
  const graded = [];
  const attempts = [];
  const statOps = [];
  let correctCount = 0;
  let answered = 0;
  let queued = 0;
  let comebacks = 0;

  for (const q of questions) {
    const topic = perTopic.get(q.topic) || { topic: q.topic, total: 0, correct: 0 };
    topic.total += 1;
    perTopic.set(q.topic, topic);

    const a = given.get(String(q._id));
    const timeTaken = Math.min(Math.round(Math.max(0, Number(a?.timeTaken) || 0)), claimed.durationSec);
    if (!a?.answer?.trim()) {
      graded.push({ questionId: q._id, answer: '', isCorrect: false, timeTaken });
      continue;
    }
    answered += 1;
    const g = gradeAnswer(q, a.answer);
    const outcome = applyAnswer({ user, rewards, question: q, isCorrect: g.isCorrect, now });
    if (g.isCorrect) {
      correctCount += 1;
      topic.correct += 1;
    }
    if (outcome.outcome === 'wrong') queued += 1;
    if (outcome.outcome === 'comeback') comebacks += 1;
    graded.push({ questionId: q._id, answer: g.answer, isCorrect: g.isCorrect, timeTaken });
    attempts.push({
      userId: user._id,
      questionId: q._id,
      topic: q.topic,
      answer: g.answer,
      isCorrect: g.isCorrect,
      timeTaken,
      mode: 'test',
      testId: claimed._id,
    });
    statOps.push({
      updateOne: { filter: { _id: q._id }, update: { $inc: { 'stats.attempts': 1, 'stats.correct': g.isCorrect ? 1 : 0 } } },
    });
  }

  const size = questions.length || claimed.size;
  const score = Math.round((correctCount / size) * 100);
  const end = Math.min(now.getTime(), new Date(claimed.endsAt).getTime());
  const timeUsedSec = Math.max(1, Math.min(claimed.durationSec, Math.round((end - new Date(claimed.startedAt).getTime()) / 1000)));

  // Completion XP needs a real attempt (at least half the questions answered).
  if (answered >= Math.ceil(size / 2)) rewards.addXp(XP_RULES.testCompleted, 'Finished a timed test');
  if (score === 100 && size >= TEST_SIZES[0]) rewards.award('quant-ace');
  if (score >= 80 && timeUsedSec <= claimed.durationSec / 2) rewards.award('speed-demon');
  user.stats.testsTaken = (user.stats.testsTaken || 0) + 1;
  checkRetryBadges(user, rewards);
  // A test graded after the deadline (student was away) must not move today's streak.
  if (answered && !late) rewards.active(answered);
  onCommit();
  const summary = await rewards.commit();

  claimed.set({
    answers: graded,
    correctCount,
    score,
    timeUsedSec,
    perTopic: [...perTopic.values()].sort((a, b) => topicRank(a.topic) - topicRank(b.topic)),
    xpEarned: summary.xpGained,
  });
  await claimed.save();
  if (attempts.length) await AptitudeAttempt.insertMany(attempts);
  if (statOps.length) await AptitudeQuestion.bulkWrite(statOps);
  return { test: claimed, user, summary, queued, comebacks, late };
}

export async function createTest(req, res) {
  const { size, topics } = req.valid.body;
  const now = new Date();
  const test = await withUserLock(`aptitude:${req.user._id}`, 'Still setting up your test. One moment!', async () => {
    const pool = await AptitudeQuestion.find(topics.length ? { topic: { $in: topics } } : {})
      .select('_id topic difficulty timeLimit')
      .lean();
    if (pool.length < size) {
      throw badRequest(
        topics.length
          ? `Only ${pool.length} questions match ${topics.length === 1 ? 'that topic' : 'those topics'}. Add another topic or pick a shorter test.`
          : `Only ${pool.length} aptitude questions exist so far. Pick a shorter test.`,
      );
    }
    const solved = new Set((req.user.solvedAptitude || []).map(String));
    const picked = pickTestQuestions(pool, size, solved);
    const durationSec = testDurationSec(picked);
    await AptitudeTest.updateMany({ userId: req.user._id, status: 'in_progress' }, { $set: { status: 'abandoned' } });
    return AptitudeTest.create({
      userId: req.user._id,
      questions: picked.map((q) => q._id),
      topics,
      size: picked.length,
      durationSec,
      startedAt: now,
      endsAt: new Date(now.getTime() + durationSec * 1000),
    });
  });
  res.status(201).json({ test: await runnerView(test, now) });
}

export async function listTests(req, res) {
  const tests = await AptitudeTest.find({ userId: req.user._id, status: 'submitted' }).sort({ submittedAt: -1 }).limit(20).lean();
  res.json({ items: tests.map(testSummary) });
}

export async function getTest(req, res) {
  const test = await AptitudeTest.findOne({ _id: req.valid.params.id, userId: req.user._id });
  if (!test) throw notFound('Test not found.');
  const now = new Date();

  if (test.status === 'in_progress' && now.getTime() > test.endsAt.getTime() + TEST_GRACE_MS) {
    // Time ran out while the student was away: grade whatever was saved.
    const out = await withUserLock(`aptitude:${req.user._id}`, 'Still grading your test. One moment!', () =>
      finalizeTest(test, req.user._id, null, now),
    );
    return res.json({
      test: await reportView(out.test),
      autoSubmitted: !out.already,
      rewards: out.summary || null,
      user: out.user ? serializeUser(out.user, { includePrivate: true }) : undefined,
    });
  }
  if (test.status === 'in_progress') return res.json({ test: await runnerView(test, now) });
  if (test.status === 'abandoned') return res.json({ test: testSummary(test) });
  res.json({ test: await reportView(test) });
}

/** Autosave while the clock runs, so a refresh or a closed tab never loses answers. */
export async function saveTestProgress(req, res) {
  const test = await AptitudeTest.findOne({ _id: req.valid.params.id, userId: req.user._id }).select('status endsAt questions').lean();
  if (!test) throw notFound('Test not found.');
  if (test.status !== 'in_progress') throw conflict('This test is already finished.');
  const now = new Date();
  if (now.getTime() > new Date(test.endsAt).getTime() + TEST_GRACE_MS) throw conflict('Time is up for this test.');
  const answers = cleanAnswers(req.valid.body.answers, new Set(test.questions.map(String)));
  await AptitudeTest.updateOne({ _id: test._id, status: 'in_progress' }, { $set: { answers } });
  res.json({ savedAt: now, saved: answers.length });
}

export async function submitTest(req, res) {
  const out = await withUserLock(`aptitude:${req.user._id}`, 'Still grading your test. One moment!', async () => {
    const test = await AptitudeTest.findOne({ _id: req.valid.params.id, userId: req.user._id });
    if (!test) throw notFound('Test not found.');
    if (test.status === 'abandoned') throw conflict('This test was replaced by a newer one.');
    if (test.status === 'submitted') return { test, already: true };
    const answers = cleanAnswers(req.valid.body.answers, new Set(test.questions.map(String)));
    return finalizeTest(test, req.user._id, answers, new Date());
  });

  const report = await reportView(out.test);
  if (out.already) return res.json({ test: report, alreadySubmitted: true });
  res.json({
    test: report,
    rewards: out.summary,
    queued: out.queued,
    comebacks: out.comebacks,
    late: out.late,
    user: serializeUser(out.user, { includePrivate: true }),
  });
}
