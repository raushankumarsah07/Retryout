import { Router } from 'express';
import {
  getSubmission,
  listSubmissions,
  listSubmissionsSchema,
  runBodySchema,
  runCode,
  submissionIdSchema,
  submitBodySchema,
  submitCode,
} from '../controllers/submission.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { runLimiter, submitLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/run', requireAuth, runLimiter, validate({ body: runBodySchema }), runCode);
router.post('/submit', requireAuth, submitLimiter, validate({ body: submitBodySchema }), submitCode);
router.get('/', requireAuth, validate({ query: listSubmissionsSchema }), listSubmissions);
router.get('/:id', requireAuth, validate({ params: submissionIdSchema }), getSubmission);

export default router;
