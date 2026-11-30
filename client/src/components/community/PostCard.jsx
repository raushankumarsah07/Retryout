import { motion } from 'framer-motion';
import { MessageSquare, Pin, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { postPath, storyVerdict, toPlainText } from '../../lib/community.js';
import { cn, compactNumber } from '../../lib/utils.js';
import { AttemptMeter, AuthorLine, ProblemChip, TagList, VerifiedChip } from './PostBits.jsx';
import { VoteControl } from './VoteControl.jsx';

function AttemptTile({ attempts, verified }) {
  return (
    <div
      className={cn(
        'relative flex w-[68px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border px-1 py-3 text-center sm:w-20',
        verified ? 'border-success/30 bg-success/[0.07]' : 'border-warning/30 bg-warning/[0.07]',
      )}
    >
      <span
        className="pointer-events-none absolute -top-6 left-1/2 h-12 w-12 -translate-x-1/2 rounded-full blur-2xl"
        style={{ background: verified ? 'rgba(0,229,168,0.35)' : 'rgba(255,176,32,0.35)' }}
        aria-hidden="true"
      />
      <span className="relative font-display text-[28px] font-bold leading-none sm:text-[32px]">
        <span className="bg-gradient-to-b from-warning to-success bg-clip-text text-transparent">{attempts}</span>
      </span>
      <span className="relative mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">attempts</span>
    </div>
  );
}

/** Card for a thread or Retry Story in the community feed. The whole card links to the post. */
export function PostCard({ post, onChange, onTag, activeTag, index = 0, pinned = false, fresh = false }) {
  const story = post.kind === 'story';
  const deleted = post.isDeleted;
  const excerpt = useMemo(() => toPlainText(post.content || ''), [post.content]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: fresh ? 0 : Math.min(index, 8) * 0.045, duration: 0.32, ease: 'easeOut' }}
    >
    <article
      className={cn(
        'card card-hover group relative flex gap-4 p-4 sm:p-5',
        pinned && 'border-gradient',
        fresh && 'border-primary/50 shadow-[0_0_0_3px_rgba(124,92,255,0.16)]',
      )}
    >
      {story && <AttemptTile attempts={post.attempts} verified={post.verified} />}

      <div className="min-w-0 flex-1">
        {(pinned || fresh || (story && (post.verified || post.problem))) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            {pinned && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-warning-fg">
                <Pin size={12} aria-hidden="true" /> Featured
              </span>
            )}
            {fresh && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary-fg">
                <Sparkles size={11} aria-hidden="true" /> Just posted
              </span>
            )}
            {story && post.verified && <VerifiedChip />}
            {story && <span className="text-xs font-semibold text-warning-fg">{storyVerdict(post.attempts)}</span>}
          </div>
        )}

        <h3 className="font-display text-[17px] font-semibold leading-snug sm:text-lg">
          <Link
            to={postPath(post)}
            className={cn(
              'rounded outline-none transition-colors after:absolute after:inset-0 after:rounded-2xl after:content-[""] group-hover:text-primary-fg focus-visible:after:ring-2 focus-visible:after:ring-primary/60',
              deleted && 'italic text-muted',
            )}
          >
            {deleted ? 'This post was deleted' : post.title}
          </Link>
        </h3>

        {story && (
          <div className="relative z-10 mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <AttemptMeter attempts={post.attempts} size="sm" />
            {post.problem && <ProblemChip problem={post.problem} />}
          </div>
        )}

        {!deleted && excerpt && <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-muted sm:line-clamp-3">{excerpt}</p>}

        {(post.tags?.length > 0 || (!story && post.problem)) && (
          <div className="relative z-10 mt-3 flex flex-wrap items-center gap-2">
            {!story && post.problem && <ProblemChip problem={post.problem} />}
            <TagList tags={post.tags} onSelect={onTag} active={activeTag} />
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <AuthorLine author={post.author} createdAt={post.createdAt} isEdited={post.isEdited} size={30} />
          <div className="relative z-10 flex items-center gap-2">
            {!deleted && <VoteControl post={post} onChange={onChange} size="sm" />}
            <span
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-3 font-mono text-[12px] font-semibold text-muted"
              title={`${post.replyCount} replies`}
            >
              <MessageSquare size={14} aria-hidden="true" />
              {compactNumber(post.replyCount)}
              <span className="sr-only">replies</span>
            </span>
          </div>
        </div>
      </div>
    </article>
    </motion.div>
  );
}

export function PostCardSkeleton({ story = false }) {
  return (
    <div className="card flex gap-4 p-5" aria-hidden="true">
      {story && <div className="skeleton h-[92px] w-20 shrink-0 rounded-xl" />}
      <div className="flex-1 space-y-3">
        <div className="skeleton h-5 w-3/4" />
        <div className="skeleton h-3.5 w-full" />
        <div className="skeleton h-3.5 w-5/6" />
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <div className="skeleton h-8 w-8 rounded-full" />
            <div className="skeleton h-3.5 w-28" />
          </div>
          <div className="skeleton h-8 w-24 rounded-full" />
        </div>
      </div>
    </div>
  );
}
