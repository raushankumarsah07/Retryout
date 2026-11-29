// Copy for verdicts. Failures get an encouraging line instead of a cold error.

export const RETRY_MESSAGES = [
  'Not yet. Every retry gets you closer.',
  'Failure is data. Read it, then retry.',
  'Every engineer you admire has a long Wrong Answer history.',
  'You just found an edge case. That is progress.',
  'Close. The bug is usually smaller than it looks.',
  'Retries build the muscle. Go again.',
];

const VERDICT_TIPS = {
  'Wrong Answer': 'Compare your output with the expected one, then trace that input by hand.',
  'Time Limit Exceeded': 'The logic may be right but too slow. Look for an approach with a better time complexity.',
  'Runtime Error': 'Your code crashed. Check array bounds, empty inputs, null pointers and recursion depth.',
  'Compilation Error': 'The compiler is your first reviewer. Fix the line it points to and run again.',
};

export function retryMessage(attemptNumber = 1) {
  return RETRY_MESSAGES[(Math.max(1, attemptNumber) - 1) % RETRY_MESSAGES.length];
}

export const verdictTip = (verdict) => VERDICT_TIPS[verdict] || '';

export const VERDICT_TONE = {
  Accepted: 'success',
  'Wrong Answer': 'danger',
  'Runtime Error': 'danger',
  'Time Limit Exceeded': 'warning',
  'Compilation Error': 'warning',
  'Internal Error': 'muted',
};

export function formatMemory(kb) {
  if (kb == null || !Number.isFinite(kb)) return '—';
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`;
}

export function formatRuntime(ms) {
  if (ms == null || !Number.isFinite(ms)) return '—';
  return ms < 10 ? `${ms.toFixed(2)} ms` : `${Math.round(ms)} ms`;
}
