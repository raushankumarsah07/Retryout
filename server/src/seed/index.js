// Seeds the Retryout database: problems, aptitude questions, the admin account and a
// cast of demo students with realistic practice history.
//
//   npm run seed              -> update content + reset demo users (real users are untouched)
//   npm run seed -- --fresh   -> wipe the whole Retryout database first
//   npm run seed -- --content-only -> only problems + aptitude questions
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Activity } from '../models/Activity.js';
import { AptitudeAttempt } from '../models/AptitudeAttempt.js';
import { AptitudeQuestion } from '../models/AptitudeQuestion.js';
import { AptitudeTest } from '../models/AptitudeTest.js';
import { ChatSession } from '../models/ChatSession.js';
import { Comment } from '../models/Comment.js';
import { Draft } from '../models/Draft.js';
import { Problem } from '../models/Problem.js';
import { ProblemProgress } from '../models/ProblemProgress.js';
import { Submission } from '../models/Submission.js';
import { User } from '../models/User.js';
import { createDemoUsers, demoEmails, ensureAdmin } from './accounts.js';
import { seedCommunity } from './community.js';
import { seedAptitude, seedProblems } from './content.js';
import { simulateDemoActivity } from './demoActivity.js';
import { recomputeContentStats } from './stats.js';

const MODELS = [User, Problem, AptitudeQuestion, Submission, ProblemProgress, Draft, Activity, AptitudeAttempt, AptitudeTest, Comment, ChatSession];

export async function removeDemoUsers() {
  const users = await User.find({ email: { $in: demoEmails() } }).select('_id').lean();
  const ids = users.map((u) => u._id);
  if (!ids.length) return 0;
  const comments = await Comment.find({ userId: { $in: ids } }).select('_id').lean();
  const commentIds = comments.map((c) => c._id);
  await Promise.all([
    Submission.deleteMany({ userId: { $in: ids } }),
    ProblemProgress.deleteMany({ userId: { $in: ids } }),
    Draft.deleteMany({ userId: { $in: ids } }),
    Activity.deleteMany({ userId: { $in: ids } }),
    AptitudeAttempt.deleteMany({ userId: { $in: ids } }),
    AptitudeTest.deleteMany({ userId: { $in: ids } }),
    ChatSession.deleteMany({ userId: { $in: ids } }),
    Comment.deleteMany({ $or: [{ _id: { $in: commentIds } }, { rootId: { $in: commentIds } }, { parentId: { $in: commentIds } }] }),
  ]);
  // Remove their votes from everyone else's posts and fix the cached scores.
  await Comment.updateMany({ $or: [{ upvotes: { $in: ids } }, { downvotes: { $in: ids } }] }, [
    {
      $set: {
        upvotes: { $setDifference: ['$upvotes', ids] },
        downvotes: { $setDifference: ['$downvotes', ids] },
      },
    },
    { $set: { score: { $subtract: [{ $size: '$upvotes' }, { $size: '$downvotes' }] } } },
  ], { updatePipeline: true });
  await User.deleteMany({ _id: { $in: ids } });
  return ids.length;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const fresh = args.has('--fresh');
  const contentOnly = args.has('--content-only');
  const quiet = args.has('--quiet');
  const log = (...m) => !quiet && console.log(...m);

  await connectDB(env.MONGODB_URI);
  const dbName = mongoose.connection.name;
  log(`\n[seed] Connected to database "${dbName}"`);

  // Let the automatic index builds finish before a wipe, then rebuild explicitly:
  // Model.init() only runs once per process, so it would not notice the dropped database.
  await Promise.all(MODELS.map((m) => m.init()));
  if (fresh) {
    if (env.isProd && !args.has('--yes')) {
      throw new Error('Refusing to wipe a production database without --yes.');
    }
    await mongoose.connection.dropDatabase();
    log(`[seed] --fresh: dropped database "${dbName}"`);
  }
  await Promise.all(MODELS.map((m) => m.createIndexes()));

  const problems = await seedProblems();
  log(`[seed] Problems: ${problems.total} (${problems.created} new, ${problems.updated} updated)`);
  const aptitude = await seedAptitude();
  log(
    `[seed] Aptitude questions: ${aptitude.total} (${aptitude.created} new, ${aptitude.updated} updated${aptitude.removed ? `, ${aptitude.removed} removed` : ''})`,
  );

  if (!contentOnly) {
    const admin = await ensureAdmin();
    log(`[seed] Admin: ${admin.user.email} ${admin.created ? `(created, password from ADMIN_PASSWORD)` : '(already existed, password unchanged)'}`);

    const removed = await removeDemoUsers();
    if (removed) log(`[seed] Removed ${removed} old demo users and their activity`);
    const cast = await createDemoUsers();
    const summary = await simulateDemoActivity(cast, { log });
    log(`[seed] Demo users: ${cast.length} created${summary ? `, ${summary}` : ''}`);
    log(`[seed] Community: ${await seedCommunity(cast)}`);
    log(`[seed] Demo login: ${env.DEMO_EMAIL} / ${env.DEMO_PASSWORD} (all demo students share this password)`);
  }

  await recomputeContentStats();
  log('[seed] Problem and question stats recomputed');
  log('[seed] Done. Fail. Retry. Crack it.\n');
}

const isDirectRun = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isDirectRun) {
  main()
    .then(() => disconnectDB())
    .catch(async (err) => {
      console.error('\n[seed] Failed:', err.message);
      if (/ECONNREFUSED|querySrv|Server selection/i.test(err.message)) {
        console.error('Is MongoDB running? Check MONGODB_URI in server/.env (see README "Setup").');
      }
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
