import { Problem } from '../models/Problem.js';
import { dayKey } from '../utils/dates.js';

const SUMMARY_FIELDS = '_id slug title difficulty topic companyTags stats order isPublished type';

// Remember today's pick so it stays stable for the whole day, even if problems are added.
let cache = { key: null, problemId: null };

function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Today's Daily Challenge: the same DSA problem for everyone, chosen from the date. */
export async function getDailyProblem(date = new Date()) {
  const key = dayKey(date);

  if (cache.key === key && cache.problemId) {
    const cached = await Problem.findById(cache.problemId).select(SUMMARY_FIELDS).lean();
    if (cached?.isPublished && cached.type === 'dsa') return { key, problem: cached };
  }

  const problems = await Problem.find({ type: 'dsa', isPublished: true }).select(SUMMARY_FIELDS).sort({ order: 1, _id: 1 }).lean();
  if (!problems.length) return { key, problem: null };

  const problem = problems[fnv1a(`retryout-daily:${key}`) % problems.length];
  cache = { key, problemId: problem._id };
  return { key, problem };
}

export function resetDailyCache() {
  cache = { key: null, problemId: null };
}
