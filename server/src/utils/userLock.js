import { HttpError } from './httpError.js';

// One in-flight action per key (e.g. per user): stops double clicks from double-counting
// rewards and keeps the free judge quota safe. Fine for a single API instance.
const inFlight = new Set();

export async function withUserLock(key, message, fn) {
  if (inFlight.has(key)) throw new HttpError(429, message);
  inFlight.add(key);
  try {
    return await fn();
  } finally {
    inFlight.delete(key);
  }
}
