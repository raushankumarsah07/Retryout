import { AptitudeAttempt } from '../models/AptitudeAttempt.js';
import { AptitudeQuestion } from '../models/AptitudeQuestion.js';
import { Problem } from '../models/Problem.js';
import { Submission } from '../models/Submission.js';

/** Rebuild cached counters (submissions, accepted, solvers, attempts) from the raw records. */
export async function recomputeContentStats() {
  const problemStats = await Submission.aggregate([
    {
      $group: {
        _id: '$problemId',
        submissions: { $sum: 1 },
        accepted: { $sum: { $cond: [{ $eq: ['$verdict', 'Accepted'] }, 1, 0] } },
        solvers: { $addToSet: { $cond: [{ $eq: ['$verdict', 'Accepted'] }, '$userId', '$$REMOVE'] } },
      },
    },
    { $project: { submissions: 1, accepted: 1, solvers: { $size: '$solvers' } } },
  ]);
  await Problem.updateMany({}, { $set: { stats: { submissions: 0, accepted: 0, solvers: 0 } } });
  if (problemStats.length) {
    await Problem.bulkWrite(
      problemStats.map((s) => ({
        updateOne: {
          filter: { _id: s._id },
          update: { $set: { stats: { submissions: s.submissions, accepted: s.accepted, solvers: s.solvers } } },
        },
      })),
    );
  }

  const questionStats = await AptitudeAttempt.aggregate([
    { $group: { _id: '$questionId', attempts: { $sum: 1 }, correct: { $sum: { $cond: ['$isCorrect', 1, 0] } } } },
  ]);
  await AptitudeQuestion.updateMany({}, { $set: { stats: { attempts: 0, correct: 0 } } });
  if (questionStats.length) {
    await AptitudeQuestion.bulkWrite(
      questionStats.map((s) => ({
        updateOne: { filter: { _id: s._id }, update: { $set: { stats: { attempts: s.attempts, correct: s.correct } } } },
      })),
    );
  }
}
