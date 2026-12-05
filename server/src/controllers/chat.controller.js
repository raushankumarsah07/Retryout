import { z } from 'zod';
import { ChatSession } from '../models/ChatSession.js';
import { Submission } from '../models/Submission.js';
import { buildSystemPrompt } from '../services/ai/prompt.js';
import { badRequest } from '../utils/httpError.js';

const ACTIONS = ['hint', 'why-failed', 'explain', 'review', 'complexity', 'next', 'custom'];
const HISTORY_LIMIT = 10;

const contextSchema = z
  .object({
    page: z.string().max(40).optional(),
    kind: z.enum(['dsa', 'aptitude', 'general']).optional(),
    slug: z.string().max(120).optional(),
    title: z.string().max(200).optional(),
    difficulty: z.string().max(20).optional(),
    topic: z.string().max(80).optional(),
    description: z.string().max(4000).optional(),
    language: z.string().max(30).optional(),
    code: z.string().max(8000).optional(),
    attempts: z.coerce.number().int().min(0).max(10000).optional(),
    failedAttempts: z.coerce.number().int().min(0).max(10000).optional(),
    lastVerdict: z.string().max(40).optional(),
    lastSubmissionId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    questionId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    answer: z.string().max(200).optional(),
    lastResult: z.string().max(20).optional(),
    options: z.array(z.string().max(300)).max(8).optional(),
  })
  .strict()
  .optional();

export const chatBodySchema = z
  .object({
    message: z.string().trim().min(1, 'Type a message first.').max(2000),
    action: z.enum(ACTIONS).default('custom'),
    context: contextSchema,
  })
  .strict();

function writeEvent(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function publicMessages(messages = []) {
  return messages.slice(-HISTORY_LIMIT).map((m) => ({
    role: m.role,
    content: m.content,
    createdAt: m.createdAt,
  }));
}

async function loadFailure(userId, submissionId) {
  if (!submissionId) return null;
  const submission = await Submission.findOne({ _id: submissionId, userId })
    .select('verdict failedTest')
    .lean();
  if (!submission?.failedTest) return null;
  const test = submission.failedTest;
  return {
    verdict: submission.verdict,
    isHidden: Boolean(test.isHidden),
    label: test.label || '',
    input: test.input || '',
    expected: test.expected || '',
    output: test.output || test.stdout || '',
  };
}

export async function getChat(req, res) {
  const session = await ChatSession.findOne({ userId: req.user._id }).lean();
  const ai = req.app.locals.ai;
  res.json({
    messages: publicMessages(session?.messages),
    provider: ai?.name || 'offline',
    live: Boolean(ai?.live),
  });
}

export async function clearChat(req, res) {
  await ChatSession.deleteOne({ userId: req.user._id });
  res.json({ ok: true });
}

export async function postChat(req, res) {
  const ai = req.app.locals.ai;
  if (!ai?.stream) throw badRequest('Retry Buddy is not available right now.');

  const { message, action, context = {} } = req.valid.body;
  const failure = await loadFailure(req.user._id, context.lastSubmissionId);
  const system = buildSystemPrompt({ ...context, action }, failure);

  let session = await ChatSession.findOne({ userId: req.user._id });
  if (!session) session = new ChatSession({ userId: req.user._id, messages: [] });
  const history = session.messages.slice(-HISTORY_LIMIT).map((m) => ({ role: m.role, content: m.content }));

  res.status(200);
  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  writeEvent(res, 'meta', { provider: ai.name, live: Boolean(ai.live) });

  const ac = new AbortController();
  const onClose = () => ac.abort();
  req.on('close', onClose);

  let full = '';
  try {
    for await (const piece of ai.stream({
      system,
      messages: [...history, { role: 'user', content: message }],
      action,
      context,
      message,
      signal: ac.signal,
    })) {
      if (!piece) continue;
      full += piece;
      writeEvent(res, 'delta', { text: piece });
    }
    if (!full.trim()) {
      full = 'I lost that thought. Ask me again and I will retry.';
      writeEvent(res, 'delta', { text: full });
    }
    const now = new Date();
    session.messages.push({ role: 'user', content: message, createdAt: now });
    session.messages.push({ role: 'assistant', content: full.slice(0, 12000), createdAt: now });
    session.messages = session.messages.slice(-HISTORY_LIMIT);
    await session.save();
    writeEvent(res, 'done', { message: full });
  } catch (err) {
    if (!ac.signal.aborted) {
      const text = err?.message || 'Retry Buddy could not answer just now. Please retry.';
      writeEvent(res, 'error', { error: text });
    }
  } finally {
    req.off('close', onClose);
    res.end();
  }
}
