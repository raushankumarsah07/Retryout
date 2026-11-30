import { Router } from 'express';
import {
  communityStats,
  createPost,
  createPostSchema,
  createReply,
  deletePost,
  editPostSchema,
  getPost,
  listPosts,
  listPostsSchema,
  postIdSchema,
  replyBodySchema,
  storySuggestions,
  updatePost,
  votePost,
  voteBodySchema,
} from '../controllers/comment.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { postLimiter, voteLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', validate({ query: listPostsSchema }), listPosts);
router.get('/stats', communityStats);
router.get('/story-suggestions', requireAuth, storySuggestions);
router.get('/:id', validate({ params: postIdSchema }), getPost);

router.post('/', requireAuth, postLimiter, validate({ body: createPostSchema }), createPost);
router.post('/:id/replies', requireAuth, postLimiter, validate({ params: postIdSchema, body: replyBodySchema }), createReply);
router.patch('/:id', requireAuth, postLimiter, validate({ params: postIdSchema, body: editPostSchema }), updatePost);
router.delete('/:id', requireAuth, validate({ params: postIdSchema }), deletePost);
router.post('/:id/vote', requireAuth, voteLimiter, validate({ params: postIdSchema, body: voteBodySchema }), votePost);

export default router;
