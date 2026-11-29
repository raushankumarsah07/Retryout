export function cn(...parts) {
  return parts.flat(Infinity).filter(Boolean).join(' ');
}

export const DIFFICULTY_STYLES = {
  Easy: 'text-success-fg bg-success/12 border-success/30',
  Medium: 'text-warning-fg bg-warning/12 border-warning/30',
  Hard: 'text-danger-fg bg-danger/12 border-danger/30',
};

export const VERDICT_STYLES = {
  Accepted: 'text-success-fg',
  'Wrong Answer': 'text-danger-fg',
  'Time Limit Exceeded': 'text-warning-fg',
  'Runtime Error': 'text-danger-fg',
  'Compilation Error': 'text-warning-fg',
  'Internal Error': 'text-muted',
};

export function formatNumber(n) {
  if (n == null || Number.isNaN(n)) return '0';
  return new Intl.NumberFormat('en-IN').format(n);
}

export function compactNumber(n) {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

export function timeAgo(date) {
  if (!date) return '';
  const seconds = (new Date(date).getTime() - Date.now()) / 1000;
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatDate(date, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-IN', opts);
}

/** "Due now", "Due in 2 days", "Overdue by 1 day" */
export function dueLabel(date) {
  const diff = new Date(date).getTime() - Date.now();
  const days = Math.round(diff / (24 * 3600 * 1000));
  if (diff <= 0) {
    const overdue = Math.abs(days);
    return overdue >= 1 ? `Overdue by ${overdue} day${overdue > 1 ? 's' : ''}` : 'Due now';
  }
  if (days === 0) return 'Due later today';
  return `Due in ${days} day${days > 1 ? 's' : ''}`;
}

export function initials(name = '') {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'R'
  );
}

export function pluralize(n, word, plural = `${word}s`) {
  return `${formatNumber(n)} ${n === 1 ? word : plural}`;
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
