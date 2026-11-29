import { AptitudeAttempt } from '../models/AptitudeAttempt.js';
import { RESILIENCE_RULES, XP_RULES } from '../utils/constants.js';
import { clearRetry, findRetryItem, queueFailure } from './gamification.js';

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

const squash = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * Parse a typed numeric answer. Accepts "1,250", "66%", "₹480", "Rs. 480", "7.20",
 * fractions like "36/5" and a trailing unit ("20 days", "36 km/h").
 * Returns null when the text is not a number.
 */
export function parseNumericAnswer(raw) {
  if (raw == null) return null;
  const s = String(raw)
    .trim()
    .toLowerCase()
    .replace(/^(?:rs\.?|inr|₹|\$)\s*/, '')
    .replace(/(\d),(?=\d)/g, '$1');
  const m = s.match(/^([-+]?(?:\d+(?:\.\d+)?|\.\d+))(?:\s*\/\s*(\d+(?:\.\d+)?))?\s*(?:%|[a-z][a-z/.\s]*)?$/);
  if (!m) return null;
  const value = m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]);
  return Number.isFinite(value) ? value : null;
}

/**
 * Grade an answer. Numeric answers are exact for whole numbers and allow ±0.01 when the
 * official answer has decimals. MCQ answers are compared by option text.
 * `valid` is false when the input could not be understood (empty, not an option, not a number).
 */
export function gradeAnswer(question, raw) {
  const text = String(raw ?? '').trim().slice(0, 120);
  if (!text) return { valid: false, isCorrect: false, answer: '' };

  if (question.type === 'numeric') {
    const value = parseNumericAnswer(text);
    if (value == null) return { valid: false, isCorrect: false, answer: text };
    const expected = Number(question.correctAnswer);
    const tolerance = Number.isInteger(expected) ? 1e-9 : 0.01 + 1e-9;
    return { valid: true, isCorrect: Math.abs(value - expected) <= tolerance, answer: text };
  }

  const option = (question.options || []).find((o) => squash(o) === squash(text));
  if (!option) return { valid: false, isCorrect: false, answer: text };
  return { valid: true, isCorrect: squash(option) === squash(question.correctAnswer), answer: option };
}

// ---------------------------------------------------------------------------
// Per-user status
// ---------------------------------------------------------------------------

export function aptitudeRetryItem(user, questionId) {
  return user ? findRetryItem(user, { kind: 'aptitude', questionId }) : null;
}

/** questionId -> number of answers the user has given (practice and tests). */
export async function attemptCounts(user) {
  if (!user) return new Map();
  const rows = await AptitudeAttempt.aggregate([
    { $match: { userId: user._id } },
    { $group: { _id: '$questionId', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
}

/** needs-retry (in the Retry Queue) > solved > attempted > todo. `attempted` is anything with .has(id). */
export function aptitudeStatus(user, questionId, attempted = new Map()) {
  if (!user) return 'todo';
  const id = String(questionId);
  if (aptitudeRetryItem(user, questionId)) return 'needs-retry';
  if ((user.solvedAptitude || []).some((q) => String(q) === id)) return 'solved';
  if (attempted.has(id)) return 'attempted';
  return 'todo';
}

// ---------------------------------------------------------------------------
// Rewards (shared by practice answers and timed tests)
// ---------------------------------------------------------------------------

const solveXp = (difficulty) => XP_RULES.aptitudeCorrect[difficulty] ?? XP_RULES.aptitudeCorrect.Easy;

/**
 * Apply one graded answer to the user document inside a reward session.
 *
 * - Wrong: goes into the Retry Queue (reminders after 1, 3 and 7 days).
 * - Right on a fresh question: solve XP.
 * - Right on a question waiting in the Retry Queue whose retry is due: a comeback.
 *   The item leaves the queue and the student earns solve XP (if new), comeback XP
 *   and Resilience.
 * - Right on a queued question that is not due yet: no rewards, because the answer
 *   was just seen. The spaced retry is what proves it stuck.
 * - Right again on an already solved question: practice only.
 *
 * Returns { outcome: 'wrong' | 'solved' | 'comeback' | 'scheduled' | 'repeat', retry, cleared, fails }.
 */
export function applyAnswer({ user, rewards, question, isCorrect, now = new Date() }) {
  const ref = { kind: 'aptitude', questionId: question._id };
  const wasSolved = (user.solvedAptitude || []).some((id) => String(id) === String(question._id));
  user.stats.aptitudeAttempts = (user.stats.aptitudeAttempts || 0) + 1;

  if (!isCorrect) {
    const { item, added } = queueFailure(user, { ...ref, topic: question.topic }, now);
    return { outcome: 'wrong', retry: item, added };
  }

  user.stats.aptitudeCorrect = (user.stats.aptitudeCorrect || 0) + 1;
  const queued = findRetryItem(user, ref);

  if (queued && now < new Date(queued.nextRetryDate)) return { outcome: 'scheduled', retry: queued };

  if (!wasSolved) {
    user.solvedAptitude.addToSet(question._id);
    rewards.addXp(solveXp(question.difficulty), `Solved ${question.difficulty === 'Easy' ? 'an' : 'a'} ${question.difficulty} aptitude question`);
    rewards.award('first-solve');
  }

  if (!queued) return { outcome: wasSolved ? 'repeat' : 'solved' };

  const cleared = clearRetry(user, ref);
  const fails = Math.max(1, cleared?.failCount || 1);
  const counted = Math.min(fails, 3);
  user.stats.aptitudeComebacks = (user.stats.aptitudeComebacks || 0) + 1;
  rewards.markComeback();
  if (fails >= 3) rewards.award('comeback-kid');
  rewards.addXp(counted * XP_RULES.aptitudeComeback, `Comeback bonus (${fails} missed ${fails === 1 ? 'try' : 'tries'} first)`);
  const mult = RESILIENCE_RULES.difficultyMultiplier[question.difficulty] ?? 1;
  rewards.addResilience(RESILIENCE_RULES.aptitudeComeback * counted * mult);
  return { outcome: 'comeback', cleared, fails };
}

/** Retry-themed badges that can trigger from any kind of practice. */
export function checkRetryBadges(user, rewards) {
  if ((user.stats.retriedProblems || 0) + (user.stats.aptitudeComebacks || 0) >= 10) rewards.award('never-give-up');
}

// ---------------------------------------------------------------------------
// Test building
// ---------------------------------------------------------------------------

function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick `size` questions spread evenly across topics (round robin), preferring
 * questions the student has not solved yet so repeat tests stay fresh.
 */
export function pickTestQuestions(pool, size, solvedIds = new Set(), random = Math.random) {
  const byTopic = new Map();
  for (const q of shuffle(pool, random)) {
    if (!byTopic.has(q.topic)) byTopic.set(q.topic, []);
    byTopic.get(q.topic).push(q);
  }
  const queues = shuffle([...byTopic.values()], random).map((list) => [
    ...list.filter((q) => !solvedIds.has(String(q._id))),
    ...list.filter((q) => solvedIds.has(String(q._id))),
  ]);
  const picked = [];
  while (picked.length < size && queues.some((q) => q.length)) {
    for (const queue of queues) {
      if (picked.length >= size) break;
      if (queue.length) picked.push(queue.shift());
    }
  }
  return shuffle(picked, random);
}

/** Test duration: the sum of each question's target time, rounded up to 30 seconds. */
export const testDurationSec = (questions) =>
  Math.ceil(questions.reduce((sum, q) => sum + (q.timeLimit || 60), 0) / 30) * 30;
