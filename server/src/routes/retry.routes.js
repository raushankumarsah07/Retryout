import { Router } from 'express';
import { getRetryQueue } from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, getRetryQueue);

export default router;
