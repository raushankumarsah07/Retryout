import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Clock, ExternalLink, MessageSquare, MessagesSquare, RefreshCw, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFeed } from '../../hooks/useFeed.js';
import { communityApi, DELETED_PATCH, LIMITS, postPath } from '../../lib/community.js';
import { cn, pluralize } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { EmptyState } from '../ui/Chip.jsx';
import { Markdown } from '../ui/Markdown.jsx';
import { Segmented } from '../ui/Segmented.jsx';
import { SkeletonText } from '../ui/Skeleton.jsx';
import { OwnerActions, useDeletePost } from './PostActions.jsx';
import { AuthorLine } from './PostBits.jsx';
import { InlineThread, LoginToJoin, ReplyComposer } from './ReplyThread.jsx';
import { VoteControl } from './VoteControl.jsx';

export const SORT_OPTIONS = [
  { value: 'top', label: 'Top', icon: TrendingUp },
  { value: 'latest', label: 'Latest', icon: Clock },
];

/** "3 replies" toggle that expands the conversation in place. */
export function RepliesToggle({ count, open, onToggle, controls }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition',
        open ? 'border-primary/50 bg-primary/10 text-primary-fg' : 'border-line bg-surface-2/60 text-muted hover:border-line-strong hover:text-fg',
      )}
    >
      <MessageSquare size={14} aria-hidden="true" />
      {count ? pluralize(count, 'reply', 'replies') : 'Reply'}
      <ChevronDown size={14} className={cn('transition-transform', open && 'rotate-180')} aria-hidden="true" />
    </button>
  );
}

export function Collapse({ open, id, children }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          id={id}
          key="collapse"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DiscussionItem({ post, index, onChange, onDelete, onGone }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const panelId = `discussion-replies-${post.id}`;

  const save = async (content) => {
    const { data } = await communityApi.update(post.id, { content });
    onChange(data.post);
    toast.success('Comment updated.');
  };

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ delay: post.fresh ? 0 : Math.min(index, 6) * 0.04, duration: 0.28 }}
      className={cn(
        'rounded-2xl border bg-surface-2/30 p-4',
        post.fresh ? 'border-primary/40 shadow-[0_0_0_3px_rgba(124,92,255,0.12)]' : 'border-line',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <AuthorLine author={post.author} createdAt={post.createdAt} isEdited={post.isEdited} size={30} showCollege={false} />
        {!editing && <OwnerActions post={post} onEdit={() => setEditing(true)} onDelete={onDelete} className="-mr-1.5 -mt-1" />}
      </div>

      <div className="mt-3">
        {editing ? (
          <ReplyComposer
            initialValue={post.content}
            submitLabel="Save"
            autoFocus
            rows={4}
            minLength={LIMITS.discussion.min}
            maxLength={LIMITS.discussion.max}
            onSubmit={save}
            onCancel={() => setEditing(false)}
            onDone={() => setEditing(false)}
          />
        ) : post.isDeleted ? (
          <p className="text-[14px] italic text-muted">This comment was deleted. The replies are still here.</p>
        ) : (
          <Markdown className="text-[15px]">{post.content}</Markdown>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!post.isDeleted && <VoteControl post={post} onChange={onChange} size="sm" />}
        <RepliesToggle count={post.replyCount} open={open} onToggle={() => setOpen((o) => !o)} controls={panelId} />
        <Link
          to={postPath(post)}
          className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
          aria-label="Open this conversation on its own page"
          title="Open in Community"
        >
          <ExternalLink size={15} aria-hidden="true" />
        </Link>
      </div>

      <Collapse open={open} id={panelId}>
        <div className="mt-4 border-t border-line pt-4">
          <InlineThread
            postId={post.id}
            onCountChange={(n) => onChange({ id: post.id, replyCount: n })}
            onRootGone={() => onGone(post.id)}
            composerPlaceholder="Reply to this comment…"
          />
        </div>
      </Collapse>
    </motion.li>
  );
}

export function FeedSkeleton({ rows = 3 }) {
  return (
    <ul className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="rounded-2xl border border-line p-4">
          <div className="flex items-center gap-2.5">
            <div className="skeleton h-8 w-8 rounded-full" />
            <div className="skeleton h-3.5 w-32" />
          </div>
          <SkeletonText lines={2} className="mt-4" />
          <div className="mt-4 flex gap-2">
            <div className="skeleton h-8 w-24 rounded-full" />
            <div className="skeleton h-8 w-20 rounded-full" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function FeedError({ error, onRetry }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger-fg" role="alert">
      {error}
      <Button size="xs" variant="secondary" onClick={onRetry}>
        <RefreshCw size={12} aria-hidden="true" /> Try again
      </Button>
    </div>
  );
}

/** Discussion tab on a coding problem: ask doubts, share insights, vote and reply. */
export function ProblemDiscussion({ problem, onCountDelta }) {
  const { isAuthed } = useAuth();
  const [sort, setSort] = useState('top');
  const feed = useFeed({ kind: 'discussion', problem: problem.slug, sort }, { limit: 10 });

  const post = async (content) => {
    const { data } = await communityApi.create({ kind: 'discussion', problem: problem.slug, content });
    feed.prependItem({ ...data.post, fresh: true });
    onCountDelta?.(1);
    toast.success('Comment posted.');
  };

  const removal = useDeletePost({
    noun: 'comment',
    onDeleted: (target, mode) => {
      if (mode === 'soft') feed.updateItem({ id: target.id, ...DELETED_PATCH });
      else feed.removeItem(target.id);
      onCountDelta?.(-1);
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <MessagesSquare size={20} className="text-cyan" aria-hidden="true" /> Discussion
          </h2>
          <p className="meta mt-0.5">
            {feed.loading && !feed.items.length ? 'Loading the conversation…' : pluralize(feed.total, 'comment')}
          </p>
        </div>
        <Segmented options={SORT_OPTIONS} value={sort} onChange={setSort} ariaLabel="Sort comments" />
      </div>

      {isAuthed ? (
        <div className="rounded-2xl border border-line bg-surface-2/30 p-3">
          <ReplyComposer
            placeholder="Ask a doubt, share an insight or cheer someone on…"
            submitLabel="Post comment"
            rows={3}
            minLength={LIMITS.discussion.min}
            maxLength={LIMITS.discussion.max}
            onSubmit={post}
          />
          <p className="meta mt-2 px-1">Hints and approaches are welcome. Keep full solutions for the Solutions tab.</p>
        </div>
      ) : (
        <LoginToJoin text="Log in to ask a doubt or share an insight." />
      )}

      {feed.error && !feed.items.length ? (
        <FeedError error={feed.error} onRetry={feed.reload} />
      ) : feed.loading && !feed.items.length ? (
        <FeedSkeleton />
      ) : feed.items.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No discussion yet"
          description="Be the first to ask a question or share what tripped you up. Someone else is probably stuck on the same thing."
        />
      ) : (
        <ul className={cn('space-y-3 transition-opacity', feed.loading && 'opacity-60')} aria-busy={feed.loading}>
          <AnimatePresence initial={false}>
            {feed.items.map((item, index) => (
              <DiscussionItem
                key={item.id}
                post={item}
                index={index}
                onChange={feed.updateItem}
                onDelete={removal.ask}
                onGone={feed.removeItem}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {feed.hasMore && (
        <div className="flex justify-center">
          <Button variant="secondary" size="sm" onClick={feed.loadMore} loading={feed.loadingMore}>
            Load more comments
          </Button>
        </div>
      )}

      {removal.dialog}
    </div>
  );
}
