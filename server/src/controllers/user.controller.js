import { z } from 'zod';
import { User } from '../models/User.js';
import { notFound } from '../utils/httpError.js';
import { serializeUser } from '../utils/serializers.js';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id.');

const avatarSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^preset:[a-z0-9-]{1,30}$/.test(v) || /^https:\/\/[^\s"'<>]+$/.test(v), {
    message: 'Avatar must be an https:// image URL or a preset.',
  });

export const updateMeSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    college: z.string().trim().max(120).optional(),
    bio: z.string().trim().max(280).optional(),
    avatar: avatarSchema.optional(),
  })
  .strict();

export async function updateMe(req, res) {
  Object.assign(req.user, req.valid.body);
  await req.user.save();
  res.json({ user: serializeUser(req.user, { includePrivate: true }) });
}

export async function getPublicProfile(req, res) {
  const user = await User.findById(req.valid.params.id);
  if (!user || user.isBanned) throw notFound('User not found.');
  res.json({ user: serializeUser(user) });
}
