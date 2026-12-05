import { Router } from 'express';
import { z } from 'zod';
import {
  aptitudeBodySchema,
  createProblem,
  createQuestion,
  deleteProblem,
  deleteQuestion,
  getAdminProblem,
  getAdminQuestion,
  listAdminProblems,
  listAdminQuestions,
  problemBodySchema,
  updateProblem,
  updateQuestion,
} from '../controllers/admin.controller.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const idParams = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id.') });

router.use(requireAdmin);

router.get('/problems', listAdminProblems);
router.post('/problems', validate({ body: problemBodySchema }), createProblem);
router.get('/problems/:id', validate({ params: idParams }), getAdminProblem);
router.put('/problems/:id', validate({ params: idParams, body: problemBodySchema }), updateProblem);
router.delete('/problems/:id', validate({ params: idParams }), deleteProblem);

router.get('/aptitude', listAdminQuestions);
router.post('/aptitude', validate({ body: aptitudeBodySchema }), createQuestion);
router.get('/aptitude/:id', validate({ params: idParams }), getAdminQuestion);
router.put('/aptitude/:id', validate({ params: idParams, body: aptitudeBodySchema }), updateQuestion);
router.delete('/aptitude/:id', validate({ params: idParams }), deleteQuestion);

export default router;
