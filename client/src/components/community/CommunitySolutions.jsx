import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Code2, ExternalLink, Lock, Share2, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMeta } from '../../context/MetaContext.jsx';
import { useFeed } from '../../hooks/useFeed.js';
import { DELETED_PATCH, postPath } from '../../lib/community.js';
import { cn, compactNumber, pluralize } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { CodeBlock } from '../ui/CodeBlock.jsx';
import { Markdown } from '../ui/Markdown.jsx';
import { Segmented } from '../ui/Segmented.jsx';
import { OwnerActions, useDeletePost } from './PostActions.jsx';
import { AuthorLine } from './PostBits.jsx';
import { Collapse, FeedError, FeedSkeleton, RepliesToggle, SORT_OPTIONS } from './ProblemDiscussion.jsx';
import { InlineThread } from './ReplyThread.jsx';
import { ShareSolutionModal } from './ShareSolutionModal.jsx';
import { VoteControl } from './VoteControl.jsx';

const LONG_EXPLANATION = 520;

export function LanguageChip({ language }) {
  const { languages } = useMeta();
  const meta = languages.find((l) => l.id === language);
  if (!meta) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2/70 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted">
      <Code2 size={11} aria-hidden="true" /> {meta.label}
    </span>
  );
}

function SolutionCard({ post, index, onChange, onEdit, onDelete, onGone }) {
  const { languages } = useMeta();
  const [showCode, setShowCode] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const long = post.content.length > LONG_EXPLANATION;
  const monaco = languages.find((l) => l.id === post.language)?.monaco || post.language;

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ delay: post.fresh ? 0 : Math.min(index, 6) * 0.04, duration: 0.28 }}
      className={cn(
        'rounded-2xl border bg-surface-2/30 p-4',
        post.fresh ? 'border-success/40 shadow-[0_0_0_3px_rgba(0,229,168,0.12)]' : 'border-line',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className={cn('font-display text-[17px] font-semibold leading-snug', post.isDeleted && 'italic text-muted')}>
            {post.isDeleted ? 'This solution was deleted' : post.title}
          </h4>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <AuthorLine author={post.author} createdAt={post.createdAt} isEdited={post.isEdited} size={26} showCollege={false} />
            {!post.isDeleted && <LanguageChip language={post.language} />}
          </div>
        </div>
        <OwnerActions post={post} onEdit={onEdit} onDelete={onDelete} className="-mr-1.5 -mt-1 shrink-0" />
      </div>

      {!post.isDeleted && (
        <>
          <div className="relative mt-3">
            <div className={cn(long && !expanded && 'max-h-40 overflow-hidden')}>
              <Markdown className="text-[15px]">{post.content}</Markdown>
            </div>
            {long && !expanded && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface to-transparent" aria-hidden="true" />
            )}
          </div>
          {long && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-1 text-[13px] font-semibold text-primary-fg hover:underline"
              aria-expanded={expanded}
            >
              {expanded ? 'Show less' : 'Read the full explanation'}
            </button>
          )}

          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowCode((v) => !v)}
              aria-expanded={showCode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2/60 px-3 py-1.5 text-[13px] font-medium text-muted transition hover:border-line-strong hover:text-fg"
            >
              <Code2 size={14} aria-hidden="true" />
              {showCode ? 'Hide code' : 'Show code'}
              <ChevronDown size={14} className={cn('transition-transform', showCode && 'rotate-180')} aria-hidden="true" />
            </button>
            <Collapse open={showCode}>
              <div className="pt-3">
                <CodeBlock code={post.code} language={monaco} maxHeight={420} />
              </div>
            </Collapse>
          </div>
        </>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!post.isDeleted && <VoteControl post={post} onChange={onChange} size="sm" />}
        <RepliesToggle count={post.replyCount} open={open} onToggle={() => setOpen((o) => !o)} controls={`solution-replies-${post.id}`} />
        <Link
          to={postPath(post)}
          className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
          aria-label="Open this solution on its own page"
          title="Open in Community"
        >
          <ExternalLink size={15} aria-hidden="true" />
        </Link>
      </div>

      <Collapse open={open} id={`solution-replies-${post.id}`}>
        <div className="mt-4 border-t border-line pt-4">
          <InlineThread
            postId={post.id}
            onCountChange={(n) => onChange({ id: post.id, replyCount: n })}
            onRootGone={() => onGone(post.id)}
            composerPlaceholder="Ask about this approach or say thanks…"
          />
        </div>
      </Collapse>
    </motion.li>
  );
}

function LockedSolutions({ items, total }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface-2/30">
      <div className="flex items-start gap-3 border-b border-line px-4 py-3.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary-fg">
          <Lock size={16} aria-hidden="true" />
        </span>
        <div>
          <p className="text-[15px] font-semibold">{pluralize(total, 'community solution')} waiting for you</p>
          <p className="meta mt-0.5">They unlock after 3 honest attempts, or as soon as you solve it. No peeking, it is how the learning sticks.</p>
        </div>
      </div>
      <ul className="divide-y divide-line">
        {items.slice(0, 5).map((post) => (
          <li key={post.id} className="flex items-center gap-3 px-4 py-3">
            <Lock size={14} className="shrink-0 text-muted" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-[14px]">{post.title}</span>
            <LanguageChip language={post.language} />
            <span className="font-mono text-[12px] text-muted" title={`${post.score} votes`}>
              ▲ {compactNumber(post.score)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Community solutions under the editorial on the Solutions tab. */
export function CommunitySolutions({ problem, progress, code, language, onCountDelta }) {
  const { isAuthed, isAdmin } = useAuth();
  const [sort, setSort] = useState('top');
  const [modal, setModal] = useState({ open: false, editing: null });
  const feed = useFeed({ kind: 'solution', problem: problem.slug, sort }, { limit: 10 });
  const unlocked = feed.meta.solutionsUnlocked !== false;
  const canShare = isAuthed && (progress?.solved || isAdmin);

  const removal = useDeletePost({
    noun: 'solution',
    onDeleted: (target, mode) => {
      if (mode === 'soft') feed.updateItem({ id: target.id, ...DELETED_PATCH });
      else feed.removeItem(target.id);
      onCountDelta?.(-1);
    },
  });

  const onSaved = (post) => {
    if (modal.editing) feed.updateItem(post);
    else {
      feed.prependItem({ ...post, fresh: true });
      onCountDelta?.(1);
    }
  };

  return (
    <section className="space-y-4 border-t border-line pt-6" aria-labelledby="community-solutions-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="community-solutions-heading" className="flex items-center gap-2 font-display text-xl font-bold">
            <Users size={20} className="text-primary-fg" aria-hidden="true" /> Community solutions
          </h3>
          <p className="meta mt-0.5">
            {feed.loading && !feed.items.length ? 'Loading…' : `${pluralize(feed.total, 'solution')} shared by fellow retriers`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {unlocked && feed.total > 1 && <Segmented options={SORT_OPTIONS} value={sort} onChange={setSort} ariaLabel="Sort solutions" />}
          {canShare && (
            <Button size="sm" variant="success" onClick={() => setModal({ open: true, editing: null })}>
              <Share2 size={14} aria-hidden="true" /> Share yours
            </Button>
          )}
        </div>
      </div>

      {isAuthed && !canShare && (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-[13px] text-muted">
          Crack this problem to share your own approach. Your explanation might be the one that makes it click for someone else.
        </p>
      )}

      {feed.error && !feed.items.length ? (
        <FeedError error={feed.error} onRetry={feed.reload} />
      ) : feed.loading && !feed.items.length ? (
        <FeedSkeleton rows={2} />
      ) : feed.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong px-5 py-8 text-center">
          <p className="font-display text-base font-semibold">No community solutions yet</p>
          <p className="meta mx-auto mt-1 max-w-sm">
            {canShare ? 'You cracked it, so you could be the first to explain how.' : 'Solve it and be the first to share how you got there.'}
          </p>
        </div>
      ) : !unlocked ? (
        <LockedSolutions items={feed.items} total={feed.total} />
      ) : (
        <ul className={cn('space-y-3 transition-opacity', feed.loading && 'opacity-60')} aria-busy={feed.loading}>
          <AnimatePresence initial={false}>
            {feed.items.map((item, index) => (
              <SolutionCard
                key={item.id}
                post={item}
                index={index}
                onChange={feed.updateItem}
                onEdit={(post) => setModal({ open: true, editing: post })}
                onDelete={removal.ask}
                onGone={feed.removeItem}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {unlocked && feed.hasMore && (
        <div className="flex justify-center">
          <Button variant="secondary" size="sm" onClick={feed.loadMore} loading={feed.loadingMore}>
            Load more solutions
          </Button>
        </div>
      )}

      <ShareSolutionModal
        open={modal.open}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        problem={problem}
        code={code}
        language={language}
        editing={modal.editing}
        onSaved={onSaved}
      />
      {removal.dialog}
    </section>
  );
}
