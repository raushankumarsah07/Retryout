import { env } from '../config/env.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: env.APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Calendar day (YYYY-MM-DD) in the app timezone. */
export const dayKey = (date = new Date()) => formatter.format(date);

export const addDays = (date, days) => new Date(date.getTime() + days * DAY_MS);

export const dayKeyOffset = (offsetDays, from = new Date()) => dayKey(addDays(from, offsetDays));

/** Day keys from (n-1) days ago up to today, oldest first. */
export function lastNDayKeys(n, from = new Date()) {
  const keys = [];
  for (let i = n - 1; i >= 0; i -= 1) keys.push(dayKeyOffset(-i, from));
  return keys;
}

/** Milliseconds until the next midnight in the app timezone (approximate across DST). */
export function msUntilNextDay(now = new Date()) {
  const today = dayKey(now);
  let probe = new Date(now.getTime() + 60 * 1000);
  // Step forward in 15-minute increments until the calendar day flips (max ~24h).
  while (dayKey(probe) === today) probe = new Date(probe.getTime() + 15 * 60 * 1000);
  // Refine to the minute.
  let lo = probe.getTime() - 15 * 60 * 1000;
  let hi = probe.getTime();
  while (hi - lo > 60 * 1000) {
    const mid = Math.floor((lo + hi) / 2);
    if (dayKey(new Date(mid)) === today) lo = mid;
    else hi = mid;
  }
  return hi - now.getTime();
}

export const DAY_IN_MS = DAY_MS;
