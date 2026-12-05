import { Router } from 'express';
import { chatBodySchema, clearChat, getChat, postChat } from '../controllers/chat.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { chatLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/', getChat);
router.delete('/', clearChat);
router.post('/', chatLimiter, validate({ body: chatBodySchema }), postChat);

export default router;
