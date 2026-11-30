import { AlertTriangle } from 'lucide-react';
import { Button } from './Button.jsx';
import { Modal } from './Modal.jsx';

/** Small "are you sure?" dialog for destructive actions. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  loading = false,
  tone = 'danger',
}) {
  return (
    <Modal open={open} onClose={loading ? undefined : onClose} size="sm" hideClose>
      <div className="flex gap-4">
        <span
          className={
            tone === 'danger'
              ? 'grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-danger/15 text-danger-fg'
              : 'grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-warning/15 text-warning-fg'
          }
        >
          <AlertTriangle size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          {description && <p className="mt-1 text-[14px] leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading} data-autofocus>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
