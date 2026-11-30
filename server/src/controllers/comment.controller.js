import { z } from 'zod';
import { Comment } from '../models/Comment.js';
import { Problem } from '../models/Problem.js';
import { ProblemProgress } from '../models/ProblemProgress.js';
import { startRewards } from '../services/gamification.js';
import { COMMENT_KINDS, COMMUNITY_TAGS, LANGUAGE_IDS, SOLUTION_UNLOCK_ATTEMPTS, XP_RULES } from '../utils/constants.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';
import { serializeAuthor } from '../utils/serializers.js';
import { withUserLock } from '../utils/userLock.js';
import { objectIdSchema } from './user.controller.js';

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9-]{1,100}$/, 'Pick a valid problem.');

const tagsSchema = z
  .array(z.enum(COMMUNITY_TAGS, { error: 'Unknown tag.' }))
  .max(3, 'Pick up to 3 tags.')
  .default([])
  .transform((tags) => [...new Set(tags)]);

const titleSchema = z
  .string({ error: 'Give your post a title.' })
  .trim()
  .min(5, 'Give your post a title (at least 5 characters).')
  .max(140, 'Keep the title under 140 characters.');

const textSchema = (min, max, what) =>
  z
    .string({ error: `Write your ${what} first.` })
    .trim()
    .min(min, min > 1 ? `Your ${what} is a little short (at least ${min} characters).` : `Write your ${what} first.`)
    .max(max, `Keep your ${what} under ${max.toLocaleString('en-IN')} characters.`);

const codeSchema = z
  .string({ error: 'Paste your code.' })
  .max(20000, 'That code is too long (20,000 characters max).')
  .refine((c) => c.trim().length > 0, 'Paste your code.');

const attemptsSchema = z.coerce
  .number({ error: 'How many attempts did it take?' })
  .int('Attempts must be a whole number.')
  .min(2, 'A retry story needs at least 2 attempts.')
  .max(500, 'That is a lot of attempts! Please enter 500 or fewer.');

const threadFields = { title: titleSchema, content: textSchema(10, 8000, 'post'), tags: tagsSchema };
const discussionFields = { content: textSchema(2, 4000, 'comment') };
const solutionFields = {
  title: titleSchema,
  content: textSchema(20, 8000, 'explanation'),
  code: codeSchema,
  language: z.enum(LANGUAGE_IDS, { error: 'Pick a language.' }),
};
const storyFields = { title: titleSchema, content: textSchema(20, 4000, 'story'), attempts: attemptsSchema, tags: tagsSchema };

export const createPostSchema = z.discriminatedUnion(
  'kind',
  [
    z.object({ kind: z.literal('thread'), ...threadFields }).strict(),
    z.object({ kind: z.literal('discussion'), problem: slugSchema, ...discussionFields }).strict(),
    z.object({ kind: z.literal('solution'), problem: slugSchema, ...solutionFields }).strict(),
    z.object({ kind: z.literal('story'), problem: slugSchema.nullable().optional(), ...storyFields }).strict(),
  ],
  { error: 'Choose what kind of post this is.' },
);

const replyFields = { content: textSchema(1, 4000, 'reply') };
export const replyBodySchema = z.object(replyFields).strict();

// Edits are re-validated against the same rules as new posts (see updatePost).
const EDIT_RULES = {
  thread: z.object(threadFields).strict(),
  discussion: z.object(discussionFields).strict(),
  solution: z.object(solutionFields).strict(),
  story: z.object(storyFields).strict(),
  reply: replyBodySchema,
};

export const editPostSchema = z
  .object({
    title: z.string().optional(),
    content: z.string().optional(),
    tags: z.array(z.string()).optional(),
    code: z.string().optional(),
    language: z.string().optional(),
    attempts: z.unknown().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.');

export const voteBodySchema = z.object({
  value: z.union([z.literal(1), z.literal(0), z.literal(-1)], { error: 'Vote must be 1, 0 or -1.' }),
});

export const postIdSchema = z.object({ id: objectIdSchema });

export const listPostsSchema = z.object({
  kind: z.enum([...COMMENT_KINDS, 'all']).default('thread'),
  problem: slugSchema.optional(),
  tag: z.preprocess((v) => (v === '' ? undefined : v), z.enum(COMMUNITY_TAGS).optional()),
  author: objectIdSchema.optional(),
  q: z.string().trim().max(80).optional().default(''),
  sort: z.enum(['latest', 'top']).default('latest'),
  preview: z.preprocess((v) => v === '1' || v === 'true' || v === true, z.boolean()).default(false),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const AUTHOR_FIELDS = 'name avatar college xp role';
const PROBLEM_FIELDS = 'slug title difficulty';
const PREVIEW_CHARS = 280;
const MAX_THREAD_REPLIES = 500;

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const idOf = (ref) => (ref && typeof ref === 'object' && ref._id ? String(ref._id) : ref ? String(ref) : null);

function withPopulate(query) {
  return query.populate('userId', AUTHOR_FIELDS).populate('problemId', PROBLEM_FIELDS);
}

function myVote(doc, viewerId) {
  if (!viewerId) return 0;
  if ((doc.upvotes || []).some((id) => String(id) === viewerId)) return 1;
  if ((doc.downvotes || []).some((id) => String(id) === viewerId)) return -1;
  return 0;
}

/** Markdown-aware plain-text excerpt for list cards. */
function excerpt(markdown = '', max = PREVIEW_CHARS) {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' [code] ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]*([-*_])([ \t]*\1){2,}[ \t]*$/gm, ' ')
    .replace(/^[ \t]*(?:(?:>[ \t]?)+|#{1,6}[ \t]+|[-*+][ \t]+|\d+[.)][ \t]+)+/gm, '')
    .replace(/(\*\*|__|~~)(?=\S)([\s\S]*?\S)\1/g, '$2')
    .replace(/(^|[^\w*])[*_](?=\S)([^*_\n]*?\S)[*_](?=[^\w*]|$)/gm, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Problems whose community solutions the viewer may read (same rule as the editorial). */
async function unlockedProblemIds(viewer, problemIds) {
  const ids = [...new Set(problemIds.filter(Boolean).map(String))];
  if (!viewer || !ids.length) return new Set();
  if (viewer.role === 'admin') return new Set(ids);
  const rows = await ProblemProgress.find({
    userId: viewer._id,
    problemId: { $in: ids },
    $or: [{ solvedAt: { $ne: null } }, { attempts: { $gte: SOLUTION_UNLOCK_ATTEMPTS } }],
  })
    .select('problemId')
    .lean();
  return new Set(rows.map((r) => String(r.problemId)));
}

function isLocked(doc, viewer, unlocked) {
  if (doc.kind !== 'solution' || !doc.problemId) return false;
  if (viewer && idOf(doc.userId) === String(viewer._id)) return false;
  return !unlocked.has(idOf(doc.problemId));
}

export function serializePost(doc, { viewer = null, locked = false, preview = false } = {}) {
  const viewerId = viewer ? String(viewer._id) : null;
  const authorDoc = doc.userId && typeof doc.userId === 'object' && doc.userId._id ? doc.userId : null;
  const isMine = Boolean(viewerId && idOf(doc.userId) === viewerId);
  const isAdmin = viewer?.role === 'admin';
  const problem = doc.problemId && doc.problemId.slug ? doc.problemId : null;
  const hidden = doc.isDeleted || locked;
  const content = hidden ? '' : preview ? excerpt(doc.content) : doc.content;

  return {
    id: String(doc._id),
    kind: doc.kind,
    parentId: doc.parentId ? String(doc.parentId) : null,
    rootId: doc.rootId ? String(doc.rootId) : null,
    depth: doc.depth || 0,
    title: doc.isDeleted ? '' : doc.title || '',
    content,
    truncated: Boolean(preview && !hidden && content.endsWith('…')),
    code: hidden || preview ? '' : doc.code || '',
    language: doc.language || null,
    tags: doc.tags || [],
    attempts: doc.attempts ?? null,
    verified: Boolean(doc.verified),
    problem: problem ? { id: String(problem._id), slug: problem.slug, title: problem.title, difficulty: problem.difficulty } : null,
    author: doc.isDeleted ? null : serializeAuthor(authorDoc),
    score: doc.score || 0,
    upvotes: doc.upvotes?.length || 0,
    downvotes: doc.downvotes?.length || 0,
    myVote: myVote(doc, viewerId),
    replyCount: doc.replyCount || 0,
    isEdited: Boolean(doc.isEdited),
    isDeleted: Boolean(doc.isDeleted),
    locked: Boolean(locked),
    isMine,
    canEdit: isMine && !doc.isDeleted && !locked,
    canDelete: (isMine || isAdmin) && !doc.isDeleted,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function loadPublishedProblem(slug) {
  const problem = await Problem.findOne({ slug, type: 'dsa', isPublished: true }).select('_id slug title difficulty').lean();
  if (!problem) throw badRequest('That problem does not exist.');
  return problem;
}

/** A story is "verified" when its attempt count matches the author's real comeback on that problem. */
async function verifyStory(userId, problemId, attempts) {
  if (!problemId) return false;
  const progress = await ProblemProgress.findOne({ userId, problemId }).select('solvedAt failsBeforeSolve').lean();
  return Boolean(progress?.solvedAt && progress.failsBeforeSolve >= 1 && progress.failsBeforeSolve + 1 === attempts);
}

async function respondWithPost(res, id, viewer, status = 200, extra = {}) {
  const doc = await withPopulate(Comment.findById(id)).lean();
  res.status(status).json({ post: serializePost(doc, { viewer }), ...extra });
}

/** Hard-delete a comment and clean up soft-deleted ancestors that no longer hold any replies. */
async function removeComment(doc) {
  await Comment.deleteOne({ _id: doc._id });
  if (!doc.rootId) return;
  const root = await Comment.findOneAndUpdate({ _id: doc.rootId }, { $inc: { replyCount: -1 } }, { returnDocument: 'after', timestamps: false }).lean();
  if (String(doc.parentId) === String(doc.rootId)) {
    if (root?.isDeleted && root.replyCount <= 0) await Comment.deleteOne({ _id: root._id });
    return;
  }
  const parent = await Comment.findOneAndUpdate({ _id: doc.parentId }, { $inc: { replyCount: -1 } }, { returnDocument: 'after', timestamps: false }).lean();
  if (parent?.isDeleted && parent.replyCount <= 0) await removeComment(parent);
}

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

export async function listPosts(req, res) {
  const { kind, problem: slug, tag, author, q, sort, preview, page, limit } = req.valid.query;
  // Deleted posts that still hold replies stay listed as "[deleted]" so their conversation remains reachable.
  const filter = { parentId: null, $or: [{ isDeleted: false }, { replyCount: { $gt: 0 } }] };
  if (kind !== 'all') filter.kind = kind;

  let problem = null;
  if (slug) {
    problem = await Problem.findOne({ slug, type: 'dsa' }).select('_id slug title difficulty').lean();
    if (!problem) throw notFound('Problem not found.');
    filter.problemId = problem._id;
  }
  if (tag) filter.tags = tag;
  if (author) {
    filter.userId = author;
    filter.isDeleted = false;
    delete filter.$or;
  }
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.isDeleted = false;
    filter.$or = [{ title: rx }, { content: rx }];
  }

  const order = sort === 'top' ? { score: -1, createdAt: -1, _id: -1 } : { createdAt: -1, _id: -1 };
  const [items, total] = await Promise.all([
    withPopulate(Comment.find(filter).sort(order).skip((page - 1) * limit).limit(limit)).lean(),
    Comment.countDocuments(filter),
  ]);

  const unlocked = await unlockedProblemIds(
    req.user,
    items.filter((c) => c.kind === 'solution').map((c) => idOf(c.problemId)),
  );
  const solutionsUnlocked = problem && kind === 'solution' ? (await unlockedProblemIds(req.user, [problem._id])).size > 0 : undefined;

  res.json({
    items: items.map((doc) => serializePost(doc, { viewer: req.user, locked: isLocked(doc, req.user, unlocked), preview })),
    page,
    limit,
    total,
    hasMore: page * limit < total,
    ...(solutionsUnlocked !== undefined ? { solutionsUnlocked } : {}),
  });
}

export async function getPost(req, res) {
  let doc = await withPopulate(Comment.findById(req.valid.params.id)).lean();
  if (!doc) throw notFound('That post could not be found. It may have been deleted.');

  // Links to a reply open the whole thread, scrolled to that reply.
  let focusId = null;
  if (doc.rootId) {
    focusId = String(doc._id);
    doc = await withPopulate(Comment.findById(doc.rootId)).lean();
    if (!doc) throw notFound('That thread could not be found. It may have been deleted.');
  }

  const unlocked = await unlockedProblemIds(req.user, doc.kind === 'solution' ? [idOf(doc.problemId)] : []);
  const locked = isLocked(doc, req.user, unlocked);
  const replies = locked
    ? []
    : await Comment.find({ rootId: doc._id }).sort({ createdAt: 1, _id: 1 }).limit(MAX_THREAD_REPLIES).populate('userId', AUTHOR_FIELDS).lean();

  res.json({
    post: serializePost(doc, { viewer: req.user, locked }),
    replies: replies.map((r) => serializePost(r, { viewer: req.user })),
    focusId,
  });
}

export async function createPost(req, res) {
  const body = req.valid.body;
  const user = req.user;

  const { id, rewards } = await withUserLock(`community:${user._id}`, 'Still posting your last message. One moment!', async () => {
    const problem = body.problem ? await loadPublishedProblem(body.problem) : null;
    const doc = {
      userId: user._id,
      kind: body.kind,
      problemId: problem?._id || null,
      title: body.title || '',
      content: body.content,
      tags: body.tags || [],
    };

    if (body.kind === 'solution') {
      const progress = await ProblemProgress.findOne({ userId: user._id, problemId: problem._id }).select('solvedAt').lean();
      if (!progress?.solvedAt && user.role !== 'admin') {
        throw forbidden('Solve this problem first, then share how you cracked it.');
      }
      doc.code = body.code;
      doc.language = body.language;
    }

    let firstVerifiedStory = false;
    if (body.kind === 'story') {
      doc.attempts = body.attempts;
      doc.isRetryStory = true;
      doc.verified = await verifyStory(user._id, problem?._id, body.attempts);
      if (doc.verified) {
        firstVerifiedStory = !(await Comment.exists({ userId: user._id, kind: 'story', problemId: problem._id, verified: true }));
      }
    }

    const created = await Comment.create(doc);

    let summary = null;
    if (body.kind === 'story') {
      const session = startRewards(user);
      user.stats.stories = (user.stats?.stories || 0) + 1;
      if (firstVerifiedStory) session.addXp(XP_RULES.story, 'Verified Retry Story');
      session.award('storyteller');
      summary = await session.commit();
    }
    return { id: created._id, rewards: summary };
  });

  await respondWithPost(res, id, req.user, 201, { rewards });
}

export async function createReply(req, res) {
  const parent = await Comment.findById(req.valid.params.id).lean();
  if (!parent) throw notFound('That post could not be found. It may have been deleted.');
  if (parent.isDeleted) throw badRequest('You cannot reply to a deleted message.');

  if (parent.kind === 'solution') {
    const unlocked = await unlockedProblemIds(req.user, [parent.problemId]);
    if (isLocked(parent, req.user, unlocked)) {
      throw forbidden(`Solve the problem or make ${SOLUTION_UNLOCK_ATTEMPTS} attempts to join this conversation.`);
    }
  }

  const rootId = parent.rootId || parent._id;
  const reply = await Comment.create({
    userId: req.user._id,
    kind: parent.kind,
    problemId: parent.problemId,
    parentId: parent._id,
    rootId,
    depth: (parent.depth || 0) + 1,
    content: req.valid.body.content,
  });

  const root = await Comment.findOneAndUpdate({ _id: rootId }, { $inc: { replyCount: 1 } }, { returnDocument: 'after', timestamps: false }).lean();
  if (parent.rootId) await Comment.updateOne({ _id: parent._id }, { $inc: { replyCount: 1 } }, { timestamps: false });

  await respondWithPost(res, reply._id, req.user, 201, { threadReplyCount: root?.replyCount ?? null });
}

export async function updatePost(req, res) {
  const doc = await Comment.findById(req.valid.params.id);
  if (!doc || doc.isDeleted) throw notFound('That post could not be found. It may have been deleted.');
  if (String(doc.userId) !== String(req.user._id)) throw forbidden('You can only edit your own posts.');

  const patch = req.valid.body;
  const rule = doc.parentId ? 'reply' : doc.kind;
  const schema = EDIT_RULES[rule];
  const allowed = Object.keys(schema.shape);
  const extra = Object.keys(patch).filter((k) => !allowed.includes(k));
  if (extra.length) throw badRequest(`You cannot change ${extra.join(', ')} on this post.`);

  const current = Object.fromEntries(allowed.map((k) => [k, k === 'tags' ? [...(doc.tags || [])] : doc[k]]));
  const parsed = schema.safeParse({ ...current, ...patch });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw badRequest(issue?.message || 'Invalid input.', parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
  }

  Object.assign(doc, parsed.data);
  if (rule === 'story' && 'attempts' in patch) doc.verified = await verifyStory(doc.userId, doc.problemId, doc.attempts);
  doc.isEdited = true;
  await doc.save();
  await respondWithPost(res, doc._id, req.user);
}

export async function deletePost(req, res) {
  const doc = await Comment.findById(req.valid.params.id).lean();
  if (!doc || doc.isDeleted) throw notFound('That post could not be found. It may have been deleted.');
  const isMine = String(doc.userId) === String(req.user._id);
  if (!isMine && req.user.role !== 'admin') throw forbidden('You can only delete your own posts.');

  // Keep the conversation readable: a post with replies becomes a "[deleted]" placeholder.
  if (doc.replyCount > 0) {
    await Comment.updateOne(
      { _id: doc._id },
      { $set: { isDeleted: true, title: '', content: '[deleted]', code: '', upvotes: [], downvotes: [], score: 0 } },
    );
    return res.json({ id: String(doc._id), deleted: 'soft' });
  }
  await removeComment(doc);
  res.json({ id: String(doc._id), deleted: 'hard' });
}

export async function votePost(req, res) {
  const { id } = req.valid.params;
  const { value } = req.valid.body;
  const uid = req.user._id;

  const doc = await Comment.findById(id).select('userId isDeleted kind problemId').lean();
  if (!doc || doc.isDeleted) throw notFound('That post could not be found. It may have been deleted.');
  if (String(doc.userId) === String(uid)) throw badRequest('You cannot vote on your own post (but we love the confidence).');
  if (doc.kind === 'solution') {
    const unlocked = await unlockedProblemIds(req.user, [doc.problemId]);
    if (isLocked(doc, req.user, unlocked)) throw forbidden('Unlock this solution before voting on it.');
  }

  const upvotes = value === 1 ? { $setUnion: ['$upvotes', [uid]] } : { $setDifference: ['$upvotes', [uid]] };
  const downvotes = value === -1 ? { $setUnion: ['$downvotes', [uid]] } : { $setDifference: ['$downvotes', [uid]] };
  const updated = await Comment.findOneAndUpdate(
    { _id: id },
    [{ $set: { upvotes, downvotes } }, { $set: { score: { $subtract: [{ $size: '$upvotes' }, { $size: '$downvotes' }] } } }],
    { returnDocument: 'after', updatePipeline: true, timestamps: false, projection: { score: 1, upvotes: 1, downvotes: 1 } },
  ).lean();
  if (!updated) throw notFound('That post could not be found. It may have been deleted.');

  res.json({ id, score: updated.score, upvotes: updated.upvotes.length, downvotes: updated.downvotes.length, myVote: value });
}

/** The logged-in student's comebacks (solved after failing), to pre-fill a verified Retry Story. */
export async function storySuggestions(req, res) {
  const rows = await ProblemProgress.find({ userId: req.user._id, solvedAt: { $ne: null }, failsBeforeSolve: { $gte: 1 } })
    .sort({ solvedAt: -1 })
    .limit(20)
    .populate('problemId', PROBLEM_FIELDS)
    .lean();
  const problemIds = rows.map((r) => r.problemId?._id).filter(Boolean);
  const shared = new Set(
    (await Comment.distinct('problemId', { userId: req.user._id, kind: 'story', parentId: null, problemId: { $in: problemIds } })).map(String),
  );
  res.json({
    items: rows
      .filter((r) => r.problemId?.slug)
      .map((r) => ({
        problem: { slug: r.problemId.slug, title: r.problemId.title, difficulty: r.problemId.difficulty },
        attempts: r.failsBeforeSolve + 1,
        solvedAt: r.solvedAt,
        shared: shared.has(String(r.problemId._id)),
      })),
  });
}

/** Header numbers, tag cloud and a featured story for the Community page. */
export async function communityStats(req, res) {
  const top = { parentId: null, isDeleted: false };
  const monthAgo = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const [byKind, replies, storyAgg, tags, featured, members] = await Promise.all([
    Comment.aggregate([{ $match: top }, { $group: { _id: '$kind', count: { $sum: 1 } } }]),
    Comment.countDocuments({ parentId: { $ne: null }, isDeleted: false }),
    Comment.aggregate([
      { $match: { ...top, kind: 'story' } },
      { $group: { _id: null, attempts: { $sum: '$attempts' }, average: { $avg: '$attempts' }, verified: { $sum: { $cond: ['$verified', 1, 0] } } } },
    ]),
    Comment.aggregate([
      { $match: { ...top, kind: { $in: ['thread', 'story'] }, 'tags.0': { $exists: true } } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]),
    withPopulate(Comment.findOne({ ...top, kind: 'story', createdAt: { $gte: monthAgo } }).sort({ score: -1, attempts: -1, createdAt: -1 })).lean(),
    Comment.distinct('userId', top),
  ]);
  const counts = Object.fromEntries(byKind.map((k) => [k._id, k.count]));
  const story = storyAgg[0] || { attempts: 0, average: 0, verified: 0 };
  res.json({
    threads: counts.thread || 0,
    stories: counts.story || 0,
    solutions: counts.solution || 0,
    discussions: counts.discussion || 0,
    replies,
    contributors: members.length,
    retriesCelebrated: story.attempts || 0,
    averageAttempts: story.average ? Math.round(story.average * 10) / 10 : 0,
    verifiedStories: story.verified || 0,
    tags: tags.map((t) => ({ tag: t._id, count: t.count })),
    featuredStory: featured ? serializePost(featured, { viewer: req.user, preview: true }) : null,
  });
}
