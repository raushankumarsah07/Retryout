import axios from 'axios';

const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const API_BASE = `${base}/api`;

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  timeout: 90000,
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
});

export function getErrorMessage(err, fallback = 'Something went wrong. Please retry.') {
  if (axios.isCancel?.(err)) return 'Request cancelled.';
  const data = err?.response?.data;
  if (data?.error) return data.error;
  if (err?.code === 'ECONNABORTED') return 'The request timed out. Please retry.';
  if (err?.message === 'Network Error') return 'Cannot reach the Retryout server. Is the API running?';
  return fallback;
}

/** POST that streams Server-Sent Events. Calls onEvent({event, data}) for each message. */
export async function streamSSE(path, body, { onEvent, signal } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    credentials: 'include',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify(body),
  });

  const type = res.headers.get('content-type') || '';
  if (!res.ok || !type.includes('text/event-stream')) {
    let message = `Request failed (${res.status}).`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* not JSON */
    }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const raw = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      let event = 'message';
      const dataLines = [];
      for (const line of raw.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
      }
      if (!dataLines.length) continue;
      let data = dataLines.join('\n');
      try {
        data = JSON.parse(data);
      } catch {
        /* plain text */
      }
      onEvent?.({ event, data });
    }
  }
}
