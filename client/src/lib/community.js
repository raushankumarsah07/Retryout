import { BookOpenCheck, Flame, MessageSquareText, MessagesSquare } from 'lucide-react';
import { api } from './api.js';

export const KIND_META = {
  thread: { label: 'Discussion', icon: MessagesSquare, tone: 'text-primary-fg', bg: 'bg-primary/15' },
  story: { label: 'Retry Story', icon: Flame, tone: 'text-warning-fg', bg: 'bg-warning/15' },
  solution: { label: 'Solution', icon: BookOpenCheck, tone: 'text-success-fg', bg: 'bg-success/15' },
  discussion: { label: 'Problem discussion', icon: MessageSquareText, tone: 'text-cyan', bg: 'bg-cyan/15' },
};

const TAG_LABELS = {
  dsa: 'DSA',
  aptitude: 'Aptitude',
  interview: 'Interview',
  placements: 'Placements',
  resources: 'Resources',
  motivation: 'Motivation',
  doubt: 'Doubt',
  'off-campus': 'Off-campus',
  resume: 'Resume',
};
export const tagLabel = (tag) => TAG_LABELS[tag] || tag;

// Same limits the API enforces, so the UI can warn before a round trip.
export const LIMITS = {
  title: { min: 5, max: 140 },
  thread: { min: 10, max: 8000 },
  story: { min: 20, max: 4000 },
  solution: { min: 20, max: 8000 },
  discussion: { min: 2, max: 4000 },
  reply: { min: 1, max: 4000 },
  attempts: { min: 2, max: 500 },
  tags: 3,
};

export const communityApi = {
  list: (params, signal) => api.get('/comments', { params, signal }),
  stats: () => api.get('/comments/stats'),
  get: (id) => api.get(`/comments/${id}`),
  create: (body) => api.post('/comments', body),
  reply: (id, content) => api.post(`/comments/${id}/replies`, { content }),
  update: (id, patch) => api.patch(`/comments/${id}`, patch),
  remove: (id) => api.delete(`/comments/${id}`),
  vote: (id, value) => api.post(`/comments/${id}/vote`, { value }),
  storySuggestions: () => api.get('/comments/story-suggestions'),
};

/** What the API leaves behind when a post with replies is deleted. */
export const DELETED_PATCH = {
  isDeleted: true,
  title: '',
  content: '[deleted]',
  code: '',
  author: null,
  isMine: false,
  canEdit: false,
  canDelete: false,
  score: 0,
  upvotes: 0,
  downvotes: 0,
  myVote: 0,
};

/** Optimistically apply a vote (1, 0 or -1) to a post. */
export function withVote(post, value) {
  const prev = post.myVote || 0;
  const upvotes = post.upvotes - (prev === 1 ? 1 : 0) + (value === 1 ? 1 : 0);
  const downvotes = post.downvotes - (prev === -1 ? 1 : 0) + (value === -1 ? 1 : 0);
  return { ...post, myVote: value, upvotes, downvotes, score: upvotes - downvotes };
}

/** Turn the flat reply list from GET /comments/:id into a nested tree. */
export function buildReplyTree(replies, rootId) {
  const byParent = new Map();
  for (const reply of replies) {
    const key = reply.parentId || rootId;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(reply);
  }
  const attach = (id) => (byParent.get(id) || []).map((reply) => ({ ...reply, children: attach(reply.id) }));
  return attach(rootId);
}

/** Plain-text version of markdown for card excerpts (mirrors the API's preview text). */
export function toPlainText(markdown = '') {
  return markdown
    .replace(/```[\s\S]*?```/g, ' [code] ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]*([-*_])([ \t]*\1){2,}[ \t]*$/gm, ' ')
    .replace(/^[ \t]*(?:(?:>[ \t]?)+|#{1,6}[ \t]+|[-*+][ \t]+|\d+[.)][ \t]+)+/gm, '')
    .replace(/(\*\*|__|~~)(?=\S)([\s\S]*?\S)\1/g, '$2')
    .replace(/(^|[^\w*])[*_](?=\S)([^*_\n]*?\S)[*_](?=[^\w*]|$)/gm, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Where a post lives. Problem discussions and solutions open on their own thread page too. */
export const postPath = (post) => `/community/${post.id}`;

export function storyVerdict(attempts) {
  if (attempts >= 10) return 'Marathon comeback';
  if (attempts >= 6) return 'Phoenix rise';
  if (attempts >= 4) return 'Comeback';
  return 'Quick retry';
}
