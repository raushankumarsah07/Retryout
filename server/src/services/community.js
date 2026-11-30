import { Comment } from '../models/Comment.js';

/** Totals shown on a problem's Discussion / Solutions tabs. */
export async function problemCommunityCounts(problemId) {
  const rows = await Comment.aggregate([
    { $match: { problemId, parentId: null, isDeleted: false, kind: { $in: ['discussion', 'solution', 'story'] } } },
    { $group: { _id: '$kind', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(rows.map((r) => [r._id, r.count]));
  return { discussions: counts.discussion || 0, solutions: counts.solution || 0, stories: counts.story || 0 };
}
