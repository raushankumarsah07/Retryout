import { ProblemProgress } from '../models/ProblemProgress.js';

/**
 * Status of every problem the user has touched, keyed by problem id.
 *   solved       – at least one Accepted submission
 *   needs-retry  – failed and still waiting in the Retry Queue
 *   attempted    – ran or submitted code but not solved (and not queued)
 *   todo         – never tried (not present in the map)
 */
export async function loadProblemStates(user) {
  const states = new Map();
  if (!user) return states;

  const queued = new Map();
  for (const item of user.retryQueue || []) {
    if (item.kind === 'dsa' && item.problemId) queued.set(String(item.problemId), item);
  }

  const progress = await ProblemProgress.find({ userId: user._id })
    .select('problemId attempts runs failedAttempts solvedAt lastVerdict')
    .lean();

  for (const p of progress) {
    const id = String(p.problemId);
    let status = 'todo';
    if (p.solvedAt) status = 'solved';
    else if (queued.has(id)) status = 'needs-retry';
    else if (p.attempts > 0 || p.runs > 0) status = 'attempted';
    states.set(id, {
      status,
      attempts: p.attempts || 0,
      failedAttempts: p.failedAttempts || 0,
      lastVerdict: p.lastVerdict || null,
    });
  }
  for (const id of queued.keys()) {
    if (!states.has(id)) states.set(id, { status: 'needs-retry', attempts: 0, failedAttempts: 0, lastVerdict: null });
  }
  return states;
}

/** Problem ids grouped by status, for status filters. */
export function idsByStatus(states) {
  const groups = { solved: [], 'needs-retry': [], attempted: [] };
  for (const [id, s] of states) {
    if (groups[s.status]) groups[s.status].push(id);
  }
  return groups;
}
