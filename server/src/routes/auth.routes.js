import { Router } from 'express';
import {
  googleLogin,
  googleSchema,
  login,
  loginSchema,
  logout,
  me,
  signup,
  signupSchema,
} from '../controllers/auth.controller.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/signup', authLimiter, validate({ body: signupSchema }), signup);
router.post('/login', authLimiter, validate({ body: loginSchema }), login);
router.post('/google', authLimiter, validate({ body: googleSchema }), googleLogin);
router.post('/logout', logout);
router.get('/me', me);

export default router;
