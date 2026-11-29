import { CheckCircle2, Circle, CircleDashed, RotateCcw } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export const STATUS_META = {
  solved: { icon: CheckCircle2, className: 'text-success-fg', label: 'Solved' },
  'needs-retry': { icon: RotateCcw, className: 'text-warning-fg', label: 'Needs retry' },
  attempted: { icon: CircleDashed, className: 'text-primary-fg', label: 'Attempted' },
  todo: { icon: Circle, className: 'text-muted/45', label: 'To do' },
};

export function StatusIcon({ status = 'todo', size = 18, className }) {
  const meta = STATUS_META[status] || STATUS_META.todo;
  const Icon = meta.icon;
  return (
    <span className={cn('inline-flex shrink-0', meta.className, className)} title={meta.label}>
      <Icon size={size} aria-hidden="true" strokeWidth={status === 'todo' ? 1.75 : 2.25} />
      <span className="sr-only">{meta.label}</span>
    </span>
  );
}
