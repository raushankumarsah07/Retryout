import { Router } from 'express';
import {
  getDailyChallenge,
  getProblem,
  getProblemSummary,
  listProblems,
  listQuerySchema,
  slugParamsSchema,
} from '../controllers/problem.controller.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', validate({ query: listQuerySchema }), listProblems);
router.get('/summary', getProblemSummary);
router.get('/daily', getDailyChallenge);
router.get('/:slug', validate({ params: slugParamsSchema }), getProblem);

export default router;
