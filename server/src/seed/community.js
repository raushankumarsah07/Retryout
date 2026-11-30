// Seeds the demo community from communityContent.js: posts, replies, votes and the rewards
// (Storyteller badge, story XP) that the app itself would have given.
import mongoose from 'mongoose';
import { Activity } from '../models/Activity.js';
import { Comment } from '../models/Comment.js';
import { Problem } from '../models/Problem.js';
import { ProblemProgress } from '../models/ProblemProgress.js';
import { User } from '../models/User.js';
import { BADGE_MAP, XP_RULES } from '../utils/constants.js';
import { dayKey } from '../utils/dates.js';
import { levelInfo } from '../utils/serializers.js';
import { COMMUNITY_SOLUTIONS, DISCUSSIONS, SCRIPTED_SOLVES, STORIES, THREADS } from './communityContent.js';
import { hashString, mulberry32 } from './testkit.js';

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

function pickVoters(rng, castKeys, exclude, count) {
  const pool = castKeys.filter((k) => k !== exclude);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.max(0, Math.min(count, pool.length)));
}

/** Make sure the scripted solves exist (the activity simulation normally creates them first). */
async function ensureScriptedProgress(byKey, problemsBySlug, now) {
  let created = 0;
  for (const solve of SCRIPTED_SOLVES) {
    const user = byKey.get(solve.user);
    const problem = problemsBySlug.get(solve.problem);
    if (!user || !problem) continue;
    const solvedAt = new Date(now - solve.daysAgo * DAY - 6 * HOUR);
    const res = await ProblemProgress.updateOne(
      { userId: user._id, problemId: problem._id },
      {
        $setOnInsert: {
          firstOpenedAt: new Date(solvedAt - 2 * DAY),
          attempts: solve.attempts,
          failedAttempts: solve.attempts - 1,
          failsBeforeSolve: solve.attempts - 1,
          retriedAfterFail: solve.attempts > 1,
          lastVerdict: 'Accepted',
          lastSubmittedAt: solvedAt,
          solvedAt,
        },
      },
      { upsert: true },
    );
    if (res.upsertedCount) {
      created += 1;
      await User.updateOne({ _id: user._id }, { $addToSet: { solvedProblems: problem._id } });
    }
  }
  return created;
}

/**
 * Insert the demo community. `cast` is the [{ member, user }] list from createDemoUsers().
 * Returns a short summary for the seed log.
 */
export async function seedCommunity(cast, { now = Date.now() } = {}) {
  const byKey = new Map(cast.map(({ member, user }) => [member.key, user]));
  const castKeys = cast.map(({ member }) => member.key);
  const slugs = [...new Set([...SCRIPTED_SOLVES, ...COMMUNITY_SOLUTIONS, ...STORIES, ...DISCUSSIONS].map((p) => p.problem).filter(Boolean))];
  const problems = await Problem.find({ slug: { $in: slugs } }).select('_id slug').lean();
  const problemsBySlug = new Map(problems.map((p) => [p.slug, p]));
  const missing = slugs.filter((s) => !problemsBySlug.has(s));
  if (missing.length) throw new Error(`Community seed references unknown problems: ${missing.join(', ')}`);

  await ensureScriptedProgress(byKey, problemsBySlug, now);
  const progress = await ProblemProgress.find({ userId: { $in: [...byKey.values()].map((u) => u._id) }, solvedAt: { $ne: null } })
    .select('userId problemId failsBeforeSolve')
    .lean();
  const fails = new Map(progress.map((p) => [`${p.userId}:${p.problemId}`, p.failsBeforeSolve]));

  const docs = [];
  const latest = now - 2 * 60 * 1000;
  const at = (ms) => new Date(Math.min(ms, latest));

  function addReplies(parent, replies, rootId, depth, rng) {
    let total = 0;
    replies?.forEach((reply, i) => {
      const user = byKey.get(reply.author);
      const createdAt = at(parent.createdAt.getTime() + (reply.after ?? 2 + i * 3) * HOUR + Math.floor(rng() * 50) * 60 * 1000);
      const up = pickVoters(rng, castKeys, reply.author, reply.up || 0).map((k) => byKey.get(k)._id);
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        userId: user._id,
        kind: parent.kind,
        problemId: parent.problemId,
        parentId: parent._id,
        rootId,
        depth,
        content: reply.content,
        upvotes: up,
        downvotes: [],
        score: up.length,
        replyCount: 0,
        createdAt,
        updatedAt: createdAt,
      };
      docs.push(doc);
      const nested = addReplies(doc, reply.replies, rootId, depth + 1, rng);
      doc.replyCount = reply.replies?.length || 0;
      total += 1 + nested;
    });
    return total;
  }

  const roots = [
    ...THREADS.map((p) => ({ ...p, kind: 'thread' })),
    ...STORIES.map((p) => ({ ...p, kind: 'story' })),
    ...DISCUSSIONS.map((p) => ({ ...p, kind: 'discussion' })),
    ...COMMUNITY_SOLUTIONS.map((p) => ({ ...p, kind: 'solution' })),
  ];
  const storyRewards = new Map(); // userId -> { stories, firstAt, verifiedProblems: Set, xpByDay: Map }

  for (const post of roots) {
    const rng = mulberry32(hashString(post.key));
    const user = byKey.get(post.author);
    if (!user) throw new Error(`Community seed: unknown author "${post.author}" in ${post.key}`);
    const problem = post.problem ? problemsBySlug.get(post.problem) : null;
    const createdAt = at(now - post.daysAgo * DAY - Math.floor(rng() * 4 * 60) * 60 * 1000);
    const up = pickVoters(rng, castKeys, post.author, post.up || 0).map((k) => byKey.get(k)._id);

    let verified = false;
    if (post.kind === 'story' && problem) {
      const f = fails.get(`${user._id}:${problem._id}`);
      verified = f != null && f >= 1 && f + 1 === post.attempts;
    }
    if (post.kind === 'solution' && !fails.has(`${user._id}:${problem._id}`)) {
      throw new Error(`Community seed: ${post.author} shares a solution for ${post.problem} without solving it`);
    }

    const doc = {
      _id: new mongoose.Types.ObjectId(),
      userId: user._id,
      kind: post.kind,
      problemId: problem?._id || null,
      parentId: null,
      rootId: null,
      depth: 0,
      title: post.title || '',
      content: post.content,
      tags: post.tags || [],
      code: post.code || '',
      language: post.language || '',
      attempts: post.attempts ?? null,
      isRetryStory: post.kind === 'story',
      verified,
      upvotes: up,
      downvotes: [],
      score: up.length,
      replyCount: 0,
      createdAt,
      updatedAt: createdAt,
    };
    docs.push(doc);
    doc.replyCount = addReplies(doc, post.replies, doc._id, 1, rng);

    if (post.kind === 'story') {
      const key = String(user._id);
      const entry = storyRewards.get(key) || { user, stories: 0, firstAt: createdAt, verifiedProblems: new Set(), xpByDay: new Map() };
      entry.stories += 1;
      if (createdAt < entry.firstAt) entry.firstAt = createdAt;
      if (verified && !entry.verifiedProblems.has(String(problem._id))) {
        entry.verifiedProblems.add(String(problem._id));
        const day = dayKey(createdAt);
        entry.xpByDay.set(day, (entry.xpByDay.get(day) || 0) + XP_RULES.story);
      }
      storyRewards.set(key, entry);
    }
  }

  // Validate every document against the schema, then insert with our own timestamps.
  const prepared = await Promise.all(
    docs.map(async (d) => {
      const model = new Comment(d);
      try {
        await model.validate();
      } catch (err) {
        throw new Error(`Community seed: invalid post (${d.title || d.content.slice(0, 40)}): ${err.message}`);
      }
      return { ...model.toObject({ depopulate: true }), createdAt: d.createdAt, updatedAt: d.updatedAt };
    }),
  );
  await Comment.collection.insertMany(prepared, { ordered: true });

  // Same rewards the app gives for posting a story: the Storyteller badge and XP for verified stories.
  const storyteller = BADGE_MAP.storyteller;
  for (const entry of storyRewards.values()) {
    const fresh = await User.findById(entry.user._id).select('xp level badges stats');
    if (!fresh.badges.some((b) => b.id === storyteller.id)) {
      fresh.badges.push({ id: storyteller.id, earnedAt: entry.firstAt });
      const firstDay = dayKey(entry.firstAt);
      entry.xpByDay.set(firstDay, (entry.xpByDay.get(firstDay) || 0) + storyteller.xp);
    }
    fresh.xp = (fresh.xp || 0) + [...entry.xpByDay.values()].reduce((sum, gained) => sum + gained, 0);
    fresh.level = levelInfo(fresh.xp).level;
    fresh.stats.stories = (fresh.stats?.stories || 0) + entry.stories;
    await fresh.save();
    await Promise.all(
      [...entry.xpByDay].map(([date, gained]) =>
        Activity.updateOne({ userId: fresh._id, date }, { $inc: { xp: gained } }, { upsert: true }),
      ),
    );
  }

  const rootsCount = roots.length;
  return `${rootsCount} community posts and ${docs.length - rootsCount} replies`;
}
