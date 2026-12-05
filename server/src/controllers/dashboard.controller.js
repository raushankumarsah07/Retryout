import { z } from 'zod';
import { buildDashboard, heatmapFor, hydrateRetryQueue } from '../services/insights.js';
import { objectIdSchema } from './user.controller.js';

export const activityQuerySchema = z.object({
  days: z.coerce.number().int().min(30).max(400).default(371),
});

export async function getDashboard(req, res) {
  res.json(await buildDashboard(req.user));
}

export async function getRetryQueue(req, res) {
  const items = await hydrateRetryQueue(req.user);
  res.json({ items, dueCount: items.filter((item) => item.due).length });
}

export async function getActivity(req, res) {
  const days = req.valid?.query?.days || 371;
  const id = req.valid?.params?.id || req.user._id;
  res.json({ days: await heatmapFor(id, days) });
}

export const activityParamsSchema = z.object({ id: objectIdSchema });
