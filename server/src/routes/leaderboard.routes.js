import { Router } from 'express';
import { getLeaderboard, leaderboardQuerySchema } from '../controllers/leaderboard.controller.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', validate({ query: leaderboardQuerySchema }), getLeaderboard);

export default router;
