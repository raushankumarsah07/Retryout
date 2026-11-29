import { Router } from 'express';
import { z } from 'zod';
import { getPublicProfile, objectIdSchema, updateMe, updateMeSchema } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.patch('/me', requireAuth, validate({ body: updateMeSchema }), updateMe);
router.get('/:id', validate({ params: z.object({ id: objectIdSchema }) }), getPublicProfile);

export default router;
