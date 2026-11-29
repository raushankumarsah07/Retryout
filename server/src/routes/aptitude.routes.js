import { Router } from 'express';
import {
  answerBodySchema,
  answerQuestion,
  createTest,
  createTestSchema,
  getQuestion,
  getSolution,
  getSummary,
  getTest,
  listQuestions,
  listQuestionsSchema,
  listTests,
  questionIdSchema,
  saveTestProgress,
  submitTest,
  testAnswersSchema,
  testIdSchema,
} from '../controllers/aptitude.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { answerLimiter, testLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/summary', getSummary);
router.get('/questions', validate({ query: listQuestionsSchema }), listQuestions);
router.get('/questions/:id', validate({ params: questionIdSchema }), getQuestion);
router.post(
  '/questions/:id/answer',
  requireAuth,
  answerLimiter,
  validate({ params: questionIdSchema, body: answerBodySchema }),
  answerQuestion,
);
router.get('/questions/:id/solution', requireAuth, validate({ params: questionIdSchema }), getSolution);

router.post('/tests', requireAuth, testLimiter, validate({ body: createTestSchema }), createTest);
router.get('/tests', requireAuth, listTests);
router.get('/tests/:id', requireAuth, validate({ params: testIdSchema }), getTest);
// Autosave runs every few seconds while a test is open, so it shares the roomier answer limit.
router.patch(
  '/tests/:id/progress',
  requireAuth,
  answerLimiter,
  validate({ params: testIdSchema, body: testAnswersSchema }),
  saveTestProgress,
);
router.post(
  '/tests/:id/submit',
  requireAuth,
  testLimiter,
  validate({ params: testIdSchema, body: testAnswersSchema }),
  submitTest,
);

export default router;
