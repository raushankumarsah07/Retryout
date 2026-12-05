import { Router } from 'express';
import { z } from 'zod';
import { activityParamsSchema, activityQuerySchema, getActivity, getDashboard } from '../controllers/dashboard.controller.js';
import { getPublicProfile, objectIdSchema, updateMe, updateMeSchema } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/me/dashboard', requireAuth, getDashboard);
router.get('/me/activity', requireAuth, validate({ query: activityQuerySchema }), getActivity);
router.patch('/me', requireAuth, validate({ body: updateMeSchema }), updateMe);
router.get('/:id/activity', validate({ params: activityParamsSchema, query: activityQuerySchema }), getActivity);
router.get('/:id', validate({ params: z.object({ id: objectIdSchema }) }), getPublicProfile);

export default router;
