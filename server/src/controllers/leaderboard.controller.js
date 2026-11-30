import { z } from 'zod';
import { Activity } from '../models/Activity.js';
import { ProblemProgress } from '../models/ProblemProgress.js';
import { User } from '../models/User.js';
import { dayKey, dayKeyOffset } from '../utils/dates.js';
import { currentStreak, levelInfo } from '../utils/serializers.js';

export const leaderboardQuerySchema = z.object({
  period: z.enum(['weekly', 'all']).default('weekly'),
  scope: z.enum(['global', 'college']).default('global'),
  limit: z.coerce.number().int().min(3).max(100).default(50),
});

const WEEK_DAYS = 7;

const USER_FIELDS = {
  name: 1,
  avatar: 1,
  college: 1,
  xp: 1,
  streak: 1,
  lastActiveDate: 1,
  resilienceScore: 1,
  role: 1,
  isBanned: 1,
  solved: { $add: [{ $size: { $ifNull: ['$solvedProblems', []] } }, { $size: { $ifNull: ['$solvedAptitude', []] } }] },
  badgeCount: { $size: { $ifNull: ['$badges', []] } },
};

const eligible = (prefix = '') => ({ [`${prefix}role`]: { $ne: 'admin' }, [`${prefix}isBanned`]: { $ne: true } });

/** Rank rows by XP (equal XP shares a rank, "1, 2, 2, 4") and return the top N, the viewer's row and the total. */
function rankAndSlice(limit, viewerId) {
  return [
    { $setWindowFields: { sortBy: { xp: -1 }, output: { rank: { $rank: {} } } } },
    {
      $facet: {
        top: [{ $sort: { rank: 1, _id: 1 } }, { $limit: limit }],
        me: [{ $match: { _id: viewerId ?? null } }],
        total: [{ $count: 'n' }],
      },
    },
  ];
}

function toEntry(row, viewerId) {
  const u = row.u || row;
  const level = levelInfo(u.xp || 0);
  return {
    rank: row.rank ?? null,
    user: {
      id: String(u._id),
      name: u.name,
      avatar: u.avatar || '',
      college: u.college || '',
      level: level.level,
      levelTitle: level.title,
    },
    xp: row.xp || 0,
    totalXp: u.xp || 0,
    weeklyXp: row.weeklyXp ?? null,
    activeDays: row.activeDays ?? null,
    streak: currentStreak(u),
    resilienceScore: u.resilienceScore || 0,
    solved: u.solved || 0,
    badges: u.badgeCount || 0,
    isMe: Boolean(viewerId && String(u._id) === String(viewerId)),
  };
}

async function weeklyBoard({ since, limit, college, viewerId }) {
  const [result] = await Activity.aggregate([
    { $match: { date: { $gte: since }, xp: { $gt: 0 } } },
    { $group: { _id: '$userId', xp: { $sum: '$xp' }, activeDays: { $sum: { $cond: [{ $gt: ['$count', 0] }, 1, 0] } } } },
    { $lookup: { from: User.collection.collectionName, localField: '_id', foreignField: '_id', as: 'u', pipeline: [{ $project: USER_FIELDS }] } },
    { $unwind: '$u' },
    { $match: { ...eligible('u.'), ...(college ? { 'u.college': college } : {}) } },
    ...rankAndSlice(limit, viewerId),
  ]);
  return result;
}

async function allTimeBoard({ limit, college, viewerId }) {
  const [result] = await User.aggregate([
    { $match: { ...eligible(), xp: { $gt: 0 }, ...(college ? { college } : {}) } },
    { $project: USER_FIELDS },
    ...rankAndSlice(limit, viewerId),
  ]);
  return result;
}

async function weeklyXpFor(userIds, since) {
  if (!userIds.length) return new Map();
  const rows = await Activity.aggregate([
    { $match: { userId: { $in: userIds }, date: { $gte: since } } },
    { $group: { _id: '$userId', xp: { $sum: '$xp' } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.xp]));
}

async function spotlight(since) {
  const weekAgo = new Date(Date.now() - WEEK_DAYS * 24 * 3600 * 1000);
  const liveDays = [dayKey(), dayKeyOffset(-1)];
  const publicUser = (u) =>
    u && { id: String(u._id), name: u.name, avatar: u.avatar || '', college: u.college || '', level: levelInfo(u.xp || 0).level };

  const [comebacks, streaker, resilient] = await Promise.all([
    ProblemProgress.aggregate([
      { $match: { solvedAt: { $gte: weekAgo }, failsBeforeSolve: { $gte: 1 } } },
      { $group: { _id: '$userId', comebacks: { $sum: 1 }, fails: { $sum: '$failsBeforeSolve' } } },
      { $lookup: { from: User.collection.collectionName, localField: '_id', foreignField: '_id', as: 'u', pipeline: [{ $project: USER_FIELDS }] } },
      { $unwind: '$u' },
      { $match: eligible('u.') },
      { $sort: { comebacks: -1, fails: -1, _id: 1 } },
      { $limit: 1 },
    ]),
    User.findOne({ ...eligible(), streak: { $gt: 0 }, lastActiveDate: { $in: liveDays } })
      .sort({ streak: -1, xp: -1 })
      .select('name avatar college xp streak lastActiveDate')
      .lean(),
    User.findOne({ ...eligible(), resilienceScore: { $gt: 0 } })
      .sort({ resilienceScore: -1, xp: -1 })
      .select('name avatar college xp resilienceScore')
      .lean(),
  ]);

  const comeback = comebacks[0];
  return {
    since,
    comeback: comeback ? { user: publicUser(comeback.u), comebacks: comeback.comebacks, failedAttempts: comeback.fails } : null,
    streak: streaker ? { user: publicUser(streaker), streak: currentStreak(streaker) } : null,
    resilience: resilient ? { user: publicUser(resilient), resilienceScore: resilient.resilienceScore } : null,
  };
}

export async function getLeaderboard(req, res) {
  const { period, scope, limit } = req.valid.query;
  const viewer = req.user || null;
  const viewerId = viewer?._id || null;
  const since = dayKeyOffset(-(WEEK_DAYS - 1));

  const college = scope === 'college' ? viewer?.college?.trim() || null : null;
  if (scope === 'college' && !college) {
    return res.json({ period, scope, college: null, needsCollege: true, since, entries: [], me: null, total: 0, spotlight: await spotlight(since) });
  }

  const [board, spot] = await Promise.all([
    period === 'weekly' ? weeklyBoard({ since, limit, college, viewerId }) : allTimeBoard({ limit, college, viewerId }),
    spotlight(since),
  ]);

  const entries = board.top.map((row) => toEntry(row, viewerId));
  const weekly =
    period === 'all'
      ? await weeklyXpFor([...board.top.map((r) => r._id), ...(viewerId ? [viewerId] : [])], since)
      : null;
  if (weekly) entries.forEach((e) => (e.weeklyXp = weekly.get(e.user.id) || 0));

  let me = null;
  if (viewer) {
    const mine = board.me[0];
    if (mine) {
      me = toEntry(mine, viewerId);
    } else {
      // Not on this board yet (no XP in the period / other college): still show the viewer's own card.
      const self = await User.aggregate([{ $match: { _id: viewer._id } }, { $project: USER_FIELDS }]);
      me = self[0] ? { ...toEntry({ ...self[0], xp: period === 'all' ? self[0].xp : 0 }, viewerId), rank: null } : null;
    }
    if (me && weekly) me.weeklyXp = weekly.get(me.user.id) || 0;
  }

  res.json({
    period,
    scope,
    college,
    since,
    entries,
    me,
    total: board.total[0]?.n || 0,
    spotlight: spot,
  });
}
