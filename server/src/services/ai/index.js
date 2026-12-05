import { env } from '../../config/env.js';
import { chunkText, readSSE } from './parseSse.js';
import { offlineReply } from './prompt.js';

function offlineProvider() {
  return {
    name: 'offline',
    live: false,
    async *stream({ action, context, message, signal }) {
      yield* chunkText(offlineReply({ action, context, message }), signal);
    },
  };
}

function anthropicProvider() {
  return {
    name: 'anthropic',
    live: true,
    async *stream({ system, messages, signal }) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: env.ANTHROPIC_MODEL,
          max_tokens: 700,
          system,
          messages,
          stream: true,
        }),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        throw new Error(`Anthropic returned ${res.status}${detail ? `: ${detail.slice(0, 180)}` : ''}`);
      }
      for await (const event of readSSE(res, signal)) {
        if (event.data === '[DONE]') return;
        let payload;
        try {
          payload = JSON.parse(event.data);
        } catch {
          continue;
        }
        if (payload.type === 'content_block_delta' && payload.delta?.text) yield payload.delta.text;
        if (payload.type === 'error') throw new Error(payload.error?.message || 'Anthropic stream error');
      }
    },
  };
}

function geminiProvider() {
  return {
    name: 'gemini',
    live: true,
    async *stream({ system, messages, signal }) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
      const res = await fetch(url, {
        method: 'POST',
        signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          generationConfig: { maxOutputTokens: 700, temperature: 0.6 },
        }),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        throw new Error(`Gemini returned ${res.status}${detail ? `: ${detail.slice(0, 180)}` : ''}`);
      }
      for await (const event of readSSE(res, signal)) {
        let payload;
        try {
          payload = JSON.parse(event.data);
        } catch {
          continue;
        }
        const parts = payload.candidates?.[0]?.content?.parts || [];
        for (const part of parts) if (part.text) yield part.text;
      }
    },
  };
}

/** Pick Anthropic, Gemini, or the offline hint engine. Missing keys never throw. */
export function createAiProvider() {
  const choice = env.AI_PROVIDER;
  if (choice === 'anthropic' || (choice === 'auto' && env.ANTHROPIC_API_KEY)) {
    return env.ANTHROPIC_API_KEY ? anthropicProvider() : offlineProvider();
  }
  if (choice === 'gemini' || (choice === 'auto' && env.GEMINI_API_KEY)) {
    return env.GEMINI_API_KEY ? geminiProvider() : offlineProvider();
  }
  return offlineProvider();
}
