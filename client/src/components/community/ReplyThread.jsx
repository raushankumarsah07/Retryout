import { motion } from 'framer-motion';
import { CornerDownRight, LogIn, MessageSquareReply, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useThread } from '../../hooks/useThread.js';
import { getErrorMessage } from '../../lib/api.js';
import { buildReplyTree, communityApi, DELETED_PATCH, LIMITS } from '../../lib/community.js';
import { cn, pluralize, prefersReducedMotion } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';
import { Markdown } from '../ui/Markdown.jsx';
import { SkeletonText } from '../ui/Skeleton.jsx';
import { MarkdownEditor } from './MarkdownEditor.jsx';
import { AuthorLine } from './PostBits.jsx';
import { VoteControl } from './VoteControl.jsx';

/** Remove a reply and any soft-deleted ancestors left without replies (mirrors the API). */
function pruneAfterDelete(replies, removedId) {
  let list = replies.filter((r) => r.id !== removedId);
  let removed = 1;
  let parentId = replies.find((r) => r.id === removedId)?.parentId;
  for (;;) {
    const parent = list.find((r) => r.id === parentId);
    if (!parent) break;
    if (!parent.isDeleted || list.some((r) => r.parentId === parent.id)) {
      list = list.map((r) => (r.id === parent.id ? { ...r, replyCount: Math.max(0, (r.replyCount || 0) - 1) } : r));
      break;
    }
    list = list.filter((r) => r.id !== parent.id);
    removed += 1;
    parentId = parent.parentId;
  }
  return { list, removed };
}

const countDescendants = (node) => (node.children || []).reduce((n, child) => n + 1 + countDescendants(child), 0);

function useLoginRedirect() {
  const navigate = useNavigate();
  const location = useLocation();
  return () => navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
}

export function LoginToJoin({ text = 'Log in to join the conversation.', className }) {
  const location = useLocation();
  return (
    <div
      className={cn(
        'flex flex-col items-start gap-3 rounded-xl border border-dashed border-line-strong bg-surface-2/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <p className="text-sm text-muted">{text}</p>
      <Button size="sm" variant="secondary" to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}>
        <LogIn size={14} aria-hidden="true" /> Log in
      </Button>
    </div>
  );
}

/** Markdown box with Post / Cancel. `onSubmit(content)` may throw; the error is toasted. */
export function ReplyComposer({
  onSubmit,
  onCancel,
  onDone,
  initialValue = '',
  placeholder = 'Write a reply…',
  submitLabel = 'Reply',
  autoFocus = false,
  rows = 3,
  minLength = LIMITS.reply.min,
  maxLength = LIMITS.reply.max,
  className,
}) {
  const [text, setText] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  const ready = text.trim().length >= minLength && text.trim() !== initialValue.trim();

  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    try {
      await onSubmit(text.trim());
      setText('');
      onDone?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn('space-y-2', className)}>
      <MarkdownEditor
        value={text}
        onChange={setText}
        onSubmit={submit}
        placeholder={placeholder}
        label={placeholder}
        rows={rows}
        maxLength={maxLength}
        minLength={minLength}
        autoFocus={autoFocus}
        compact
      />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
        <Button size="sm" onClick={submit} loading={busy} disabled={!ready}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

function ActionButton({ icon: Icon, children, onClick, tone, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors',
        tone === 'danger' ? 'text-muted hover:bg-danger/10 hover:text-danger-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
        active && 'bg-surface-2 text-fg',
      )}
    >
      <Icon size={13} aria-hidden="true" />
      {children}
    </button>
  );
}

function ReplyItem({ reply, level, parentName, ctx }) {
  const { opId, focusId, maxIndent, actions, isAuthed } = ctx;
  const [mode, setMode] = useState(null); // 'reply' | 'edit' | null
  const [collapsed, setCollapsed] = useState(false);
  const ref = useRef(null);
  const focused = focusId === reply.id;
  const children = reply.children || [];
  const nested = level < maxIndent;
  const firstName = reply.author?.name?.split(' ')[0];

  useEffect(() => {
    if (!focused) return undefined;
    const t = setTimeout(
      () => ref.current?.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }),
      250,
    );
    return () => clearTimeout(t);
  }, [focused]);

  const childList = children.map((child) => (
    <ReplyItem key={child.id} reply={child} level={level + 1} parentName={reply.author?.name || 'a deleted reply'} ctx={ctx} />
  ));

  return (
    <li id={`c-${reply.id}`} className="scroll-mt-28">
      <motion.div
        ref={ref}
        initial={reply.fresh ? { opacity: 0, y: 8 } : false}
        animate={
          focused
            ? { opacity: 1, y: 0, backgroundColor: ['rgba(124,92,255,0.22)', 'rgba(124,92,255,0.05)'] }
            : { opacity: 1, y: 0 }
        }
        transition={focused ? { duration: 2.6, ease: 'easeOut' } : { duration: 0.25 }}
        className={cn('rounded-xl px-2.5 py-2 sm:px-3', focused && 'ring-1 ring-primary/40')}
      >
        {level > maxIndent && (
          <p className="mb-1 flex items-center gap-1 text-xs text-muted">
            <CornerDownRight size={12} aria-hidden="true" /> replying to {parentName}
          </p>
        )}
        <AuthorLine
          author={reply.author}
          createdAt={reply.createdAt}
          isEdited={reply.isEdited}
          isOp={Boolean(opId) && reply.author?.id === opId}
          size={28}
          showCollege={false}
        />

        <div className="mt-1.5 pl-[38px]">
          {mode === 'edit' ? (
            <ReplyComposer
              initialValue={reply.content}
              submitLabel="Save"
              autoFocus
              onSubmit={(content) => actions.edit(reply.id, content)}
              onCancel={() => setMode(null)}
              onDone={() => setMode(null)}
            />
          ) : reply.isDeleted ? (
            <p className="text-sm italic text-muted">This reply was deleted.</p>
          ) : (
            <Markdown className="text-[15px]">{reply.content}</Markdown>
          )}

          {!reply.isDeleted && mode !== 'edit' && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <VoteControl post={reply} size="sm" onChange={actions.updateLocal} />
              <ActionButton
                icon={MessageSquareReply}
                active={mode === 'reply'}
                onClick={() => (isAuthed ? setMode(mode === 'reply' ? null : 'reply') : actions.login())}
              >
                Reply
              </ActionButton>
              {reply.canEdit && (
                <ActionButton icon={Pencil} onClick={() => setMode('edit')}>
                  Edit
                </ActionButton>
              )}
              {reply.canDelete && (
                <ActionButton icon={Trash2} tone="danger" onClick={() => actions.askDelete(reply)}>
                  Delete
                </ActionButton>
              )}
            </div>
          )}

          {mode === 'reply' && (
            <ReplyComposer
              className="mt-2"
              autoFocus
              placeholder={firstName ? `Reply to ${firstName}…` : 'Write a reply…'}
              onSubmit={(content) => actions.add(reply.id, content)}
              onCancel={() => setMode(null)}
              onDone={() => setMode(null)}
            />
          )}
        </div>
      </motion.div>

      {children.length > 0 &&
        (nested ? (
          <div className="relative ml-[13px] pl-3 sm:ml-[17px] sm:pl-4">
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Expand replies' : 'Collapse replies'}
              title={collapsed ? 'Expand replies' : 'Collapse replies'}
              className="group absolute inset-y-0 left-0 flex w-3 -translate-x-1/2 justify-center"
            >
              <span className="block h-full w-px bg-line transition-colors group-hover:w-0.5 group-hover:bg-primary/70" />
            </button>
            {collapsed ? (
              <button type="button" onClick={() => setCollapsed(false)} className="ml-2 py-1.5 text-xs font-medium text-primary-fg hover:underline">
                Show {pluralize(countDescendants(reply), 'reply', 'replies')}
              </button>
            ) : (
              <ul className="space-y-0.5">{childList}</ul>
            )}
          </div>
        ) : (
          <ul className="space-y-0.5">{childList}</ul>
        ))}
    </li>
  );
}

/**
 * Nested replies under a root post with a composer, inline reply / edit / delete and votes.
 * `thread` comes from useThread(). `onCountChange(n)` reports the new total reply count.
 */
export function ReplyThread({
  thread,
  onCountChange,
  onRootGone,
  composerPlaceholder = 'Add to the conversation…',
  composerAtEnd = false,
  maxIndent = 3,
  showHeading = true,
  className,
}) {
  const { isAuthed } = useAuth();
  const login = useLoginRedirect();
  const { post, replies, setReplies, setPost, focusId } = thread;
  const tree = useMemo(() => (post ? buildReplyTree(replies, post.id) : []), [replies, post]);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  if (!post) return null;

  const setCount = (count) => {
    setPost((p) => ({ ...p, replyCount: count }));
    onCountChange?.(count);
  };

  const actions = {
    login,
    add: async (parentId, content) => {
      const { data } = await communityApi.reply(parentId, content);
      setReplies((list) => [
        ...list.map((r) => (r.id === parentId ? { ...r, replyCount: (r.replyCount || 0) + 1 } : r)),
        { ...data.post, fresh: true },
      ]);
      setCount(data.threadReplyCount ?? (post.replyCount || 0) + 1);
      toast.success('Reply posted.');
    },
    edit: async (id, content) => {
      const { data } = await communityApi.update(id, { content });
      setReplies((list) => list.map((r) => (r.id === id ? { ...r, ...data.post } : r)));
      toast.success('Reply updated.');
    },
    updateLocal: (next) => setReplies((list) => list.map((r) => (r.id === next.id ? { ...r, ...next } : r))),
    askDelete: (reply) => setPendingDelete(reply),
  };

  const confirmDelete = async () => {
    const target = pendingDelete;
    if (!target) return;
    setDeleting(true);
    try {
      const { data } = await communityApi.remove(target.id);
      if (data.deleted === 'soft') {
        setReplies((list) => list.map((r) => (r.id === target.id ? { ...r, ...DELETED_PATCH } : r)));
      } else {
        const { list, removed } = pruneAfterDelete(replies, target.id);
        setReplies(list);
        const count = Math.max(0, (post.replyCount || 0) - removed);
        setCount(count);
        if (post.isDeleted && count === 0) onRootGone?.();
      }
      toast.success('Reply deleted.');
      setPendingDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const ctx = { opId: post.author?.id, focusId, maxIndent, actions, isAuthed };

  const composer = post.isDeleted ? null : isAuthed ? (
    <ReplyComposer placeholder={composerPlaceholder} onSubmit={(content) => actions.add(post.id, content)} />
  ) : (
    <LoginToJoin />
  );

  return (
    <section className={cn('space-y-4', className)} aria-label="Replies">
      {showHeading && (
        <h3 className="font-display text-base font-semibold">
          {post.replyCount ? pluralize(post.replyCount, 'reply', 'replies') : 'Replies'}
        </h3>
      )}

      {!composerAtEnd && composer}

      {tree.length > 0 ? (
        <ul className="-mx-2.5 space-y-0.5 sm:-mx-3">
          {tree.map((reply) => (
            <ReplyItem key={reply.id} reply={reply} level={1} ctx={ctx} />
          ))}
        </ul>
      ) : (
        <p className="meta">No replies yet. Be the first to cheer, ask or add an insight.</p>
      )}

      {composerAtEnd && composer}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this reply?"
        description={
          pendingDelete?.children?.length
            ? 'Your words will be removed, but the replies to it stay so the conversation still makes sense.'
            : 'This cannot be undone.'
        }
      />
    </section>
  );
}

/** Loads a post's replies on demand (used inside problem discussions and solutions). */
export function InlineThread({ postId, onCountChange, onRootGone, composerPlaceholder, className }) {
  const thread = useThread(postId);
  if (thread.loading && !thread.post) {
    return (
      <div className={cn('space-y-3 py-2', className)} aria-busy="true">
        <SkeletonText lines={2} />
        <SkeletonText lines={2} />
      </div>
    );
  }
  if (thread.error && !thread.post) {
    return (
      <div className={cn('flex items-center gap-3 py-2 text-sm text-muted', className)}>
        {thread.error}
        <Button size="xs" variant="secondary" onClick={thread.reload}>
          <RefreshCw size={12} aria-hidden="true" /> Retry
        </Button>
      </div>
    );
  }
  return (
    <ReplyThread
      thread={thread}
      onCountChange={onCountChange}
      onRootGone={onRootGone}
      composerPlaceholder={composerPlaceholder}
      composerAtEnd
      showHeading={false}
      maxIndent={2}
      className={className}
    />
  );
}
