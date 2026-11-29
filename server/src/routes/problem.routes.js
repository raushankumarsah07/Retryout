import { Router } from 'express';
import {
  getDailyChallenge,
  getProblem,
  getProblemSummary,
  listProblems,
  listQuerySchema,
  slugParamsSchema,
} from '../controllers/problem.controller.js';
import { draftBodySchema, saveProblemDraft } from '../controllers/submission.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', validate({ query: listQuerySchema }), listProblems);
router.get('/summary', getProblemSummary);
router.get('/daily', getDailyChallenge);
router.get('/:slug', validate({ params: slugParamsSchema }), getProblem);
router.put('/:slug/draft', requireAuth, validate({ params: slugParamsSchema, body: draftBodySchema }), saveProblemDraft);

export default router;
