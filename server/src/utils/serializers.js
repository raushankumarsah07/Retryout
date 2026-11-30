import { BADGE_MAP, LEVELS } from './constants.js';
import { dayKey, dayKeyOffset } from './dates.js';

export function levelInfo(xp = 0) {
  let current = LEVELS[0];
  for (const lvl of LEVELS) if (xp >= lvl.xp) current = lvl;
  const next = LEVELS.find((l) => l.level === current.level + 1) || null;
  const progress = next ? Math.round(((xp - current.xp) / (next.xp - current.xp)) * 100) : 100;
  return {
    level: current.level,
    title: current.title,
    currentLevelXp: current.xp,
    nextLevelXp: next ? next.xp : null,
    progress: Math.max(0, Math.min(100, progress)),
  };
}

/** A streak only counts if the user was active today or yesterday. */
export function currentStreak(user) {
  if (!user?.lastActiveDate || !user.streak) return 0;
  const alive = user.lastActiveDate === dayKey() || user.lastActiveDate === dayKeyOffset(-1);
  return alive ? user.streak : 0;
}

export function serializeBadges(badges = []) {
  return badges
    .filter((b) => BADGE_MAP[b.id])
    .map((b) => ({ ...BADGE_MAP[b.id], earnedAt: b.earnedAt }));
}

export function serializeUser(user, { includePrivate = false } = {}) {
  if (!user) return null;
  const u = typeof user.toObject === 'function' ? user.toObject() : user;
  const base = {
    id: String(u._id),
    name: u.name,
    avatar: u.avatar || '',
    college: u.college || '',
    bio: u.bio || '',
    role: u.role,
    xp: u.xp || 0,
    level: levelInfo(u.xp || 0),
    streak: currentStreak(u),
    longestStreak: u.longestStreak || 0,
    lastActiveDate: u.lastActiveDate || null,
    resilienceScore: u.resilienceScore || 0,
    badges: serializeBadges(u.badges),
    solvedCount: u.solvedProblems?.length || 0,
    aptitudeSolvedCount: u.solvedAptitude?.length || 0,
    stats: u.stats || {},
    createdAt: u.createdAt,
  };
  if (!includePrivate) return base;
  return {
    ...base,
    email: u.email,
    googleLinked: Boolean(u.googleId),
    retryQueueCount: u.retryQueue?.length || 0,
  };
}

/** Compact author info for comments, leaderboards, etc. */
export function serializeAuthor(user) {
  if (!user) return { id: null, name: 'Deleted user', avatar: '', level: 1 };
  return {
    id: String(user._id),
    name: user.name,
    avatar: user.avatar || '',
    college: user.college || '',
    level: levelInfo(user.xp || 0).level,
    isAdmin: user.role === 'admin',
  };
}
