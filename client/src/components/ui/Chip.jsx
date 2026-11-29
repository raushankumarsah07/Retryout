import { cn, DIFFICULTY_STYLES } from '../../lib/utils.js';

export function Chip({ children, className, as: Tag = 'span', active, ...props }) {
  return (
    <Tag
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors',
        active ? 'border-primary/50 bg-primary/15 text-primary-fg' : 'border-line bg-surface-2/70 text-muted',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function DifficultyBadge({ difficulty, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        DIFFICULTY_STYLES[difficulty] || DIFFICULTY_STYLES.Easy,
        className,
      )}
    >
      {difficulty}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {Icon && (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface-2 text-primary-fg">
          <Icon size={26} aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {description && <p className="meta mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
