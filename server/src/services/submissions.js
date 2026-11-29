import { ProblemProgress } from '../models/ProblemProgress.js';
import { Submission } from '../models/Submission.js';
import { XP_RULES } from '../utils/constants.js';
import { getDailyProblem } from './daily.js';
import { clearRetry, comebackResilience, queueFailure, serializeRetryItem, startRewards } from './gamification.js';

export const SPEED_DEMON_MS = 5 * 60 * 1000;
const CLIP = 4000;
const clip = (s, n = CLIP) => (s == null ? s : String(s).slice(0, n));

/** The first failing test, kept server side (hidden inputs never go to the browser). */
function failedTestOf(evaluation) {
  const t = evaluation.failedIndex >= 0 ? evaluation.tests[evaluation.failedIndex] : null;
  if (!t) return undefined;
  return {
    index: t.index,
    isHidden: !!t.isHidden,
    label: t.label || '',
    input: clip(t.input),
    expected: clip(t.expected),
    output: clip(t.output),
    stdout: clip(t.stdout, 2000),
  };
}

/**
 * Apply one judged submission: attempt counter, Retry Queue, XP, resilience, badges,
 * streak and heatmap. `now` lets the demo seed replay a realistic history.
 * `daily` ({ key, problem }) can be passed to skip the daily-challenge lookup.
 */
export async function recordSubmission({ user, problem, language, code, evaluation, now = new Date(), daily }) {
  const { verdict } = evaluation;
  const accepted = verdict === 'Accepted';

  const progress = await ProblemProgress.findOneAndUpdate(
    { userId: user._id, problemId: problem._id },
    { $setOnInsert: { firstOpenedAt: now } },
    { upsert: true, returnDocument: 'after' },
  );
  const wasSolved = Boolean(progress.solvedAt);
  const failsBefore = progress.failedAttempts || 0;
  const rewards = startRewards(user, now);

  if (!wasSolved && failsBefore > 0 && !progress.retriedAfterFail) {
    progress.retriedAfterFail = true;
    user.stats.retriedProblems = (user.stats.retriedProblems || 0) + 1;
  }

  progress.attempts += 1;
  progress.lastVerdict = verdict;
  progress.lastSubmittedAt = now;
  user.stats.submissions = (user.stats.submissions || 0) + 1;

  let retryItem = null;
  let clearedRetry = null;
  let dailyBonus = 0;

  if (accepted) {
    user.stats.accepted = (user.stats.accepted || 0) + 1;
    if (!wasSolved) {
      progress.solvedAt = now;
      progress.failsBeforeSolve = failsBefore;
      user.solvedProblems.addToSet(problem._id);
      rewards.addXp(XP_RULES.solve[problem.difficulty] ?? XP_RULES.solve.Easy, `Solved ${problem.difficulty === 'Easy' ? 'an' : 'a'} ${problem.difficulty} problem`);
      if (failsBefore > 0) {
        rewards.markComeback();
        user.stats.comebacks = (user.stats.comebacks || 0) + 1;
        rewards.addXp(
          Math.min(failsBefore * XP_RULES.comebackPerFail, XP_RULES.comebackCap),
          `Comeback bonus (${failsBefore} failed ${failsBefore === 1 ? 'attempt' : 'attempts'} first)`,
        );
        rewards.addResilience(comebackResilience(failsBefore, problem.difficulty));
      }
      rewards.award('first-solve');
      if (failsBefore >= 3) rewards.award('comeback-kid');
      if (problem.difficulty === 'Hard' && failsBefore >= 5) rewards.award('phoenix');
      if (now - new Date(progress.firstOpenedAt) <= SPEED_DEMON_MS) rewards.award('speed-demon');
    }
    clearedRetry = clearRetry(user, { kind: 'dsa', problemId: problem._id });

    const today = daily ?? (await getDailyProblem(now));
    if (today?.problem && String(today.problem._id) === String(problem._id) && !user.dailyChallengesSolved.includes(today.key)) {
      user.dailyChallengesSolved.push(today.key);
      dailyBonus = rewards.addXp(XP_RULES.dailyChallenge, 'Daily Challenge bonus');
    }
  } else {
    user.stats.failedSubmissions = (user.stats.failedSubmissions || 0) + 1;
    progress.failedAttempts += 1;
    if (!wasSolved) {
      if (failsBefore === 0) user.stats.problemsFailed = (user.stats.problemsFailed || 0) + 1;
      ({ item: retryItem } = queueFailure(user, { kind: 'dsa', problemId: problem._id, topic: problem.topic?.[0] }, now));
      if ((progress.effortXp || 0) < XP_RULES.effortCapPerProblem) {
        progress.effortXp = (progress.effortXp || 0) + rewards.addXp(XP_RULES.effortPerFail, 'Effort XP (every attempt counts)');
      }
    }
  }

  if ((user.stats.retriedProblems || 0) >= 10) rewards.award('never-give-up');
  rewards.active(1);

  await progress.save();
  const summary = await rewards.commit();

  const submission = new Submission({
    userId: user._id,
    problemId: problem._id,
    language,
    code,
    verdict,
    runtime: evaluation.runtime,
    memory: evaluation.memory,
    attemptNumber: progress.attempts,
    passedCount: evaluation.passedCount,
    totalCount: evaluation.totalCount,
    errorMessage: clip(evaluation.compileOutput || evaluation.errorMessage || ''),
    failedTest: failedTestOf(evaluation),
    xpEarned: summary.xpGained,
    createdAt: now,
  });
  await submission.save({ timestamps: false });

  return {
    submission,
    progress,
    rewards: { ...summary, dailyBonus },
    retry: serializeRetryItem(retryItem),
    clearedRetry: serializeRetryItem(clearedRetry),
    firstSolve: accepted && !wasSolved,
    comeback: accepted && !wasSolved && failsBefore > 0,
  };
}

export function serializeProgress(progress, user) {
  if (!progress) return null;
  const item = (user?.retryQueue || []).find((r) => r.kind === 'dsa' && String(r.problemId) === String(progress.problemId));
  return {
    status: progress.solvedAt ? 'solved' : item ? 'needs-retry' : progress.attempts > 0 || progress.runs > 0 ? 'attempted' : 'todo',
    attempts: progress.attempts || 0,
    failedAttempts: progress.failedAttempts || 0,
    solved: Boolean(progress.solvedAt),
    solvedAt: progress.solvedAt,
    solvedOnAttempt: progress.solvedAt && progress.failsBeforeSolve != null ? progress.failsBeforeSolve + 1 : null,
    lastVerdict: progress.lastVerdict,
    firstOpenedAt: progress.firstOpenedAt,
    retry: serializeRetryItem(item),
  };
}

export function serializeSubmission(s, { withCode = false } = {}) {
  const out = {
    id: String(s._id),
    problemId: String(s.problemId?._id || s.problemId),
    language: s.language,
    verdict: s.verdict,
    runtime: s.runtime,
    memory: s.memory,
    attemptNumber: s.attemptNumber,
    passedCount: s.passedCount,
    totalCount: s.totalCount,
    xpEarned: s.xpEarned || 0,
    createdAt: s.createdAt,
  };
  if (s.problemId?.slug) {
    out.problem = { slug: s.problemId.slug, title: s.problemId.title, difficulty: s.problemId.difficulty };
  }
  if (withCode) {
    out.code = s.code;
    out.errorMessage = s.errorMessage || '';
    const t = s.failedTest;
    if (t && t.index != null) {
      out.failedTest = t.isHidden
        ? { index: t.index, isHidden: true, label: t.label }
        : { index: t.index, isHidden: false, label: t.label, input: t.input, expected: t.expected, output: t.output, stdout: t.stdout };
    }
  }
  return out;
}
