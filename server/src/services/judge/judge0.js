import { HttpError } from '../../utils/httpError.js';

const b64 = (s) => Buffer.from(String(s ?? ''), 'utf8').toString('base64');
const unb64 = (s) => (s ? Buffer.from(s, 'base64').toString('utf8') : '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const FIELDS = 'token,stdout,stderr,compile_output,message,status,time,memory';

/**
 * Minimal Judge0 CE client (public instance, RapidAPI or self-hosted).
 * All test cases of a Run/Submit go into ONE submission, so the free quotas last longer.
 */
export function createJudge0Client({ baseUrl, headers = {}, requestTimeoutMs = 45_000, maxWaitMs = 60_000, pollEveryMs = 1_200, retries = 2 }) {
  const root = baseUrl.replace(/\/$/, '');
  let waitSupported = true;

  const isDownPage = (body) => body && typeof body === 'object' && typeof body.raw === 'string' && /bad gateway|<html/i.test(body.raw);

  async function call(path, init = {}, attempt = 0) {
    let res;
    try {
      res = await fetch(`${root}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers, ...(init.headers || {}) },
        signal: AbortSignal.timeout(requestTimeoutMs),
      });
    } catch (err) {
      const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      if (!timedOut && attempt < retries) {
        await sleep(700 * (attempt + 1));
        return call(path, init, attempt + 1);
      }
      throw new HttpError(
        503,
        timedOut
          ? 'The code runner took too long to answer. Please try again in a moment.'
          : 'The code runner is not reachable right now. Check your internet connection and try again.',
      );
    }
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = { raw: text };
    }
    // The public Judge0 instance sometimes returns Cloudflare 5xx pages; retry before giving up.
    if (res.status >= 500 && attempt < retries) {
      await sleep(900 * (attempt + 1));
      return call(path, init, attempt + 1);
    }
    if (res.status === 429) {
      throw new HttpError(503, 'The code runner is busy (its free quota or rate limit was reached). Please wait a minute and retry.');
    }
    if (res.status === 401 || res.status === 403) {
      throw new HttpError(503, 'The code runner rejected our credentials. Check JUDGE0_* keys in server/.env.');
    }
    if (res.status >= 500 || isDownPage(body)) {
      throw new HttpError(
        503,
        'The code runner service (ce.judge0.com) is temporarily down. This is on their side — please try again in a few minutes.',
      );
    }
    return { status: res.status, body };
  }

  const normalize = (d) => ({
    token: d.token ?? null,
    statusId: d.status?.id ?? null,
    statusDescription: d.status?.description ?? '',
    stdout: unb64(d.stdout),
    stderr: unb64(d.stderr),
    compileOutput: unb64(d.compile_output),
    message: unb64(d.message),
    time: d.time != null ? Number(d.time) : null,
    memory: d.memory != null ? Number(d.memory) : null,
  });

  async function poll(token) {
    const deadline = Date.now() + maxWaitMs;
    while (Date.now() < deadline) {
      await sleep(pollEveryMs);
      const { status, body } = await call(`/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=${FIELDS}`);
      if (status >= 400) throw new HttpError(502, `The code runner returned an error (${status}).`);
      if (body?.status?.id > 2) return normalize(body);
    }
    throw new HttpError(504, 'The code runner is taking too long. Please try again.');
  }

  async function execute({ languageId, source, stdin, cpuTimeLimit, wallTimeLimit, memoryLimit }) {
    const payload = {
      language_id: languageId,
      source_code: b64(source),
      stdin: b64(stdin),
      ...(cpuTimeLimit ? { cpu_time_limit: cpuTimeLimit } : {}),
      ...(wallTimeLimit ? { wall_time_limit: wallTimeLimit } : {}),
      ...(memoryLimit ? { memory_limit: memoryLimit } : {}),
    };
    const query = `base64_encoded=true&fields=${FIELDS}${waitSupported ? '&wait=true' : ''}`;
    let { status, body } = await call(`/submissions?${query}`, { method: 'POST', body: JSON.stringify(payload) });

    if (status === 400 && waitSupported && /wait/i.test(JSON.stringify(body))) {
      waitSupported = false;
      ({ status, body } = await call(`/submissions?base64_encoded=true&fields=${FIELDS}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }));
    }
    if (status === 422 || status === 400) {
      const detail = body && typeof body === 'object' ? Object.entries(body).map(([k, v]) => `${k}: ${v}`).join('; ') : '';
      throw new HttpError(502, `The code runner rejected the submission${detail ? ` (${detail})` : ''}.`);
    }
    if (status >= 400 || !body) throw new HttpError(502, `The code runner returned an error (${status}).`);
    if (body.status?.id > 2) return normalize(body);
    if (!body.token) throw new HttpError(502, 'The code runner did not return a result.');
    return poll(body.token);
  }

  return { execute };
}
