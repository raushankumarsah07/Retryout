import { AptitudeAttempt } from '../models/AptitudeAttempt.js';
import { AptitudeQuestion } from '../models/AptitudeQuestion.js';
import { Problem } from '../models/Problem.js';
import { Submission } from '../models/Submission.js';
import { User } from '../models/User.js';

const CACHE_MS = 30 * 1000;
let cache = { at: 0, data: null };

/** Live platform counters for the landing page. Cached briefly so the hero stays cheap. */
export async function getPublicStats(req, res) {
  if (!cache.data || Date.now() - cache.at > CACHE_MS) {
    const [problems, aptitudeQuestions, users, submissions, aptitudeAnswers, retries, comebacks] = await Promise.all([
      Problem.countDocuments({ type: 'dsa', isPublished: true }),
      AptitudeQuestion.countDocuments({}),
      User.countDocuments({ isBanned: { $ne: true } }),
      Submission.estimatedDocumentCount(),
      AptitudeAttempt.estimatedDocumentCount(),
      Submission.countDocuments({ attemptNumber: { $gt: 1 } }),
      User.aggregate([{ $group: { _id: null, n: { $sum: { $add: ['$stats.comebacks', '$stats.aptitudeComebacks'] } } } }]),
    ]);
    cache = {
      at: Date.now(),
      data: {
        problems,
        aptitudeQuestions,
        users,
        submissions: submissions + aptitudeAnswers,
        retries,
        comebacks: comebacks[0]?.n || 0,
      },
    };
  }
  res.set('Cache-Control', 'public, max-age=30');
  res.json(cache.data);
}

export function resetStatsCache() {
  cache = { at: 0, data: null };
}
