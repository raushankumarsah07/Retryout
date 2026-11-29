import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { env } from '../config/env.js';
import { clearAuthCookie, issueAuthCookie } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { badRequest, conflict, HttpError, unauthorized } from '../utils/httpError.js';
import { serializeUser } from '../utils/serializers.js';

const SALT_ROUNDS = env.isTest ? 4 : 12;

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password is too long.')
  .regex(/[A-Za-z]/, 'Password needs at least one letter.')
  .regex(/[0-9]/, 'Password needs at least one number.');

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60),
  email: z.string().trim().toLowerCase().email('Please enter a valid email.'),
  password,
  college: z.string().trim().max(120).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email.'),
  password: z.string().min(1, 'Password is required.').max(128),
});

export const googleSchema = z.object({
  credential: z.string().min(20, 'Missing Google credential.').max(4096),
});

export async function signup(req, res) {
  const { name, email, password: plain, college } = req.valid.body;
  if (await User.exists({ email })) throw conflict('An account with this email already exists. Try logging in.');
  const passwordHash = await bcrypt.hash(plain, SALT_ROUNDS);
  const user = await User.create({ name, email, passwordHash, college });
  issueAuthCookie(res, user);
  res.status(201).json({ user: serializeUser(user, { includePrivate: true }) });
}

export async function login(req, res) {
  const { email, password: plain } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || user.isBanned) throw unauthorized('Invalid email or password.');
  if (!user.passwordHash) throw unauthorized('This account uses Google sign-in. Use "Continue with Google".');
  const ok = await bcrypt.compare(plain, user.passwordHash);
  if (!ok) throw unauthorized('Invalid email or password.');
  issueAuthCookie(res, user);
  res.json({ user: serializeUser(user, { includePrivate: true }) });
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.json({ ok: true });
}

export function me(req, res) {
  res.json({ user: req.user ? serializeUser(req.user, { includePrivate: true }) : null });
}

let googleClient;
export async function googleLogin(req, res) {
  if (!env.GOOGLE_CLIENT_ID) throw new HttpError(503, 'Google login is not configured on this server.');
  googleClient ||= new OAuth2Client(env.GOOGLE_CLIENT_ID);

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: req.valid.body.credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw unauthorized('Google sign-in failed. Please retry.');
  }
  if (!payload?.email || !payload.email_verified) throw badRequest('Your Google email is not verified.');

  const email = payload.email.toLowerCase();
  let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });
  if (user?.isBanned) throw unauthorized('This account is disabled.');
  if (user) {
    if (!user.googleId) user.googleId = payload.sub;
    if (!user.avatar && payload.picture) user.avatar = payload.picture;
    await user.save();
  } else {
    user = await User.create({
      name: (payload.name || email.split('@')[0]).slice(0, 60),
      email,
      googleId: payload.sub,
      avatar: payload.picture || '',
    });
  }
  issueAuthCookie(res, user);
  res.json({ user: serializeUser(user, { includePrivate: true }) });
}
