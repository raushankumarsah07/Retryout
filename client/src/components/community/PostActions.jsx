import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../lib/api.js';
import { communityApi } from '../../lib/community.js';
import { cn } from '../../lib/utils.js';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';

const actionClass =
  'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60';

/** Edit / Delete buttons for the author (or an admin, who can only delete). */
export function OwnerActions({ post, onEdit, onDelete, className }) {
  if (post.isDeleted || (!post.canEdit && !post.canDelete)) return null;
  return (
    <div className={cn('flex items-center gap-0.5', className)}>
      {post.canEdit && onEdit && (
        <button type="button" className={actionClass} onClick={() => onEdit(post)}>
          <Pencil size={14} aria-hidden="true" /> Edit
        </button>
      )}
      {post.canDelete && onDelete && (
        <button type="button" className={cn(actionClass, 'hover:bg-danger/10 hover:text-danger-fg')} onClick={() => onDelete(post)}>
          <Trash2 size={14} aria-hidden="true" /> Delete
        </button>
      )}
    </div>
  );
}

/**
 * Confirm-then-delete flow for a root post. Render `dialog` once; call `ask(post)`.
 * `onDeleted(post, 'soft' | 'hard')` runs after the API confirms.
 */
export function useDeletePost({ noun = 'post', onDeleted }) {
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const { data } = await communityApi.remove(target.id);
      onDeleted?.(target, data.deleted);
      toast.success(`${noun.charAt(0).toUpperCase()}${noun.slice(1)} deleted.`);
      setTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const dialog = (
    <ConfirmDialog
      open={Boolean(target)}
      onClose={() => !busy && setTarget(null)}
      onConfirm={confirm}
      loading={busy}
      title={`Delete this ${noun}?`}
      description={
        target?.replyCount
          ? 'Your words will be removed, but the replies stay so the conversation still makes sense.'
          : 'This cannot be undone.'
      }
      confirmLabel="Delete"
    />
  );

  return { ask: setTarget, dialog };
}
