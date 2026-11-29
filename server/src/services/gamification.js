import { Activity } from '../models/Activity.js';
import { BADGE_MAP, RESILIENCE_RULES, RETRY_INTERVAL_DAYS } from '../utils/constants.js';
import { addDays, dayKey, dayKeyOffset } from '../utils/dates.js';
import { levelInfo } from '../utils/serializers.js';

/** Streak as of `now`: alive only if the user was active today or yesterday. */
export function streakAt(user, now = new Date()) {
  if (!user?.lastActiveDate || !user.streak) return 0;
  return user.lastActiveDate === dayKey(now) || user.lastActiveDate === dayKeyOffset(-1, now) ? user.streak : 0;
}

/** Marks the user active on the day of `now`. Returns true when the streak grew. */
export function touchStreak(user, now = new Date()) {
  const today = dayKey(now);
  if (user.lastActiveDate === today) return false;
  const continues = user.lastActiveDate === dayKeyOffset(-1, now);
  user.streak = continues ? (user.streak || 0) + 1 : 1;
  user.longestStreak = Math.max(user.longestStreak || 0, user.streak);
  user.lastActiveDate = today;
  return true;
}

export const hasBadge = (user, id) => (user.badges || []).some((b) => b.id === id);

/** Resilience earned when something is finally solved after `fails` failed attempts. */
export function comebackResilience(fails, difficulty = 'Easy') {
  if (!fails) return 0;
  const counted = Math.min(fails, RESILIENCE_RULES.maxCountedFails);
  const mult = RESILIENCE_RULES.difficultyMultiplier[difficulty] ?? 1;
  return Math.round(counted * RESILIENCE_RULES.perFailedAttempt * mult);
}

// ---------------------------------------------------------------------------
// Retry Queue (spaced repetition: retry after 1 day, then 3 days, then 7 days)
// ---------------------------------------------------------------------------

const sameId = (a, b) => a && b && String(a) === String(b);

export function findRetryItem(user, { kind, problemId, questionId }) {
  return (user.retryQueue || []).find((item) =>
    item.kind === kind && (kind === 'dsa' ? sameId(item.problemId, problemId) : sameId(item.questionId, questionId)),
  );
}

/**
 * Record a failure. A first failure schedules a retry in 1 day. Failing a retry that was
 * due moves the item to the next interval (3 days, then 7 days). Failing again before the
 * due date just restarts the current interval.
 */
export function queueFailure(user, { kind, problemId, questionId, topic }, now = new Date()) {
  let item = findRetryItem(user, { kind, problemId, questionId });
  if (!item) {
    user.retryQueue.push({
      kind,
      problemId: kind === 'dsa' ? problemId : undefined,
      questionId: kind === 'aptitude' ? questionId : undefined,
      topic,
      failedAt: now,
      nextRetryDate: addDays(now, RETRY_INTERVAL_DAYS[0]),
      stage: 0,
      failCount: 1,
    });
    item = user.retryQueue[user.retryQueue.length - 1];
    return { item, added: true };
  }
  const wasDue = now >= new Date(item.nextRetryDate);
  if (wasDue) item.stage = Math.min((item.stage || 0) + 1, RETRY_INTERVAL_DAYS.length - 1);
  item.failCount = (item.failCount || 0) + 1;
  item.failedAt = now;
  item.nextRetryDate = addDays(now, RETRY_INTERVAL_DAYS[item.stage || 0]);
  return { item, added: false };
}

/** Remove an item after a successful retry. Returns the removed item (or null). */
export function clearRetry(user, ref) {
  const item = findRetryItem(user, ref);
  if (!item) return null;
  const snapshot = typeof item.toObject === 'function' ? item.toObject() : { ...item };
  user.retryQueue.pull(item._id);
  return snapshot;
}

export function serializeRetryItem(item) {
  if (!item) return null;
  return {
    id: String(item._id),
    kind: item.kind,
    topic: item.topic || null,
    failedAt: item.failedAt,
    nextRetryDate: item.nextRetryDate,
    stage: item.stage || 0,
    intervalDays: RETRY_INTERVAL_DAYS[item.stage || 0],
    failCount: item.failCount || 0,
  };
}

// ---------------------------------------------------------------------------
// Reward session: collects XP, resilience, badges and activity for one action,
// then saves everything at once and returns a summary the UI can celebrate.
// ---------------------------------------------------------------------------

export function startRewards(user, now = new Date()) {
  const before = { xp: user.xp || 0, level: levelInfo(user.xp || 0).level };
  const state = { xp: 0, resilience: 0, breakdown: [], badges: [], activity: 0, streakIncreased: false, comeback: false };

  const session = {
    user,
    now,
    addXp(amount, label) {
      const value = Math.round(amount || 0);
      if (value <= 0) return 0;
      user.xp = (user.xp || 0) + value;
      state.xp += value;
      state.breakdown.push({ label, xp: value });
      return value;
    },
    addResilience(points) {
      const value = Math.round(points || 0);
      if (value <= 0) return 0;
      user.resilienceScore = (user.resilienceScore || 0) + value;
      state.resilience += value;
      return value;
    },
    markComeback() {
      state.comeback = true;
    },
    award(id) {
      const badge = BADGE_MAP[id];
      if (!badge || hasBadge(user, id)) return false;
      user.badges.push({ id, earnedAt: now });
      state.badges.push(badge);
      session.addXp(badge.xp, `Badge: ${badge.name}`);
      return true;
    },
    /** Count `count` practice actions for the heatmap and keep the streak alive. */
    active(count = 1) {
      state.activity += count;
      if (touchStreak(user, now)) state.streakIncreased = true;
    },
    async commit() {
      if (user.streak >= 7) session.award('streak-7');
      if ((user.solvedProblems?.length || 0) + (user.solvedAptitude?.length || 0) >= 50) session.award('fifty-problems');
      user.level = levelInfo(user.xp || 0).level;
      await user.save();
      if (state.activity > 0 || state.xp > 0) {
        await Activity.updateOne(
          { userId: user._id, date: dayKey(now) },
          { $inc: { count: state.activity, xp: state.xp } },
          { upsert: true },
        );
      }
      return session.summary();
    },
    summary() {
      const level = levelInfo(user.xp || 0);
      // Merge repeated lines (a timed test can solve several questions at once).
      const merged = new Map();
      for (const { label, xp } of state.breakdown) {
        const row = merged.get(label) || { label, xp: 0, count: 0 };
        row.xp += xp;
        row.count += 1;
        merged.set(label, row);
      }
      return {
        xpGained: state.xp,
        breakdown: [...merged.values()].map(({ label, xp, count }) => ({ label: count > 1 ? `${label} ×${count}` : label, xp })),
        resilienceGained: state.resilience,
        resilienceScore: user.resilienceScore || 0,
        comeback: state.comeback,
        newBadges: state.badges.map((b) => ({ ...b, earnedAt: now })),
        totalXp: user.xp || 0,
        level,
        levelUp: level.level > before.level ? level : null,
        streak: streakAt(user, now),
        streakIncreased: state.streakIncreased,
      };
    },
  };
  return session;
}
