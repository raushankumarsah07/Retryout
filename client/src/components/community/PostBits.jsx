import { motion } from 'framer-motion';
import { BadgeCheck, Check, Hash, Shield, UserX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMeta } from '../../context/MetaContext.jsx';
import { KIND_META, LIMITS, tagLabel } from '../../lib/community.js';
import { cn, timeAgo } from '../../lib/utils.js';
import { Avatar } from '../ui/Avatar.jsx';

export function KindBadge({ kind, className }) {
  const meta = KIND_META[kind] || KIND_META.thread;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide', meta.bg, meta.tone, className)}>
      <meta.icon size={12} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function ProblemChip({ problem, className, onClick }) {
  if (!problem) return null;
  const dot = { Easy: 'bg-success', Medium: 'bg-warning', Hard: 'bg-danger' }[problem.difficulty] || 'bg-muted';
  return (
    <Link
      to={`/problems/${problem.slug}`}
      onClick={onClick}
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface-2/70 px-2.5 py-0.5 text-xs font-medium text-fg transition hover:border-primary/50 hover:text-primary-fg',
        className,
      )}
      title={`${problem.title} · ${problem.difficulty}`}
    >
      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dot)} aria-hidden="true" />
      <span className="truncate">{problem.title}</span>
      <span className="sr-only">({problem.difficulty})</span>
    </Link>
  );
}

const fullTimestamp = (date) => (date ? new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');

export function TagList({ tags = [], onSelect, active, className }) {
  if (!tags.length) return null;
  return (
    <ul className={cn('flex flex-wrap items-center gap-1.5', className)} aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag}>
          {onSelect ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSelect(tag);
              }}
              className={cn(
                'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium transition',
                active === tag ? 'bg-primary/20 text-primary-fg' : 'bg-surface-2 text-muted hover:text-primary-fg',
              )}
            >
              <Hash size={11} aria-hidden="true" />
              {tagLabel(tag)}
            </button>
          ) : (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-medium text-muted">
              <Hash size={11} aria-hidden="true" />
              {tagLabel(tag)}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function VerifiedChip({ className }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success-fg', className)}
      title="Verified: the attempt count matches this student's real submission history on Retryout"
    >
      <BadgeCheck size={13} aria-hidden="true" /> Verified
    </span>
  );
}

/** Avatar, name, badges and relative time for a post or reply. */
export function AuthorLine({ author, createdAt, isEdited, isOp = false, size = 32, showCollege = true, className }) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      {author ? (
        <Avatar user={author} size={size} />
      ) : (
        <span className="grid shrink-0 place-items-center rounded-full bg-surface-2 text-muted" style={{ width: size, height: size }}>
          <UserX size={size * 0.45} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 leading-tight">
        <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
          <span className={cn('truncate font-semibold', !author && 'italic text-muted')}>{author?.name || 'Deleted'}</span>
          {author?.isAdmin && (
            <span className="inline-flex items-center gap-0.5 rounded bg-primary/15 px-1 text-[10px] font-bold uppercase tracking-wide text-primary-fg">
              <Shield size={10} aria-hidden="true" /> Team
            </span>
          )}
          {isOp && author && (
            <span className="rounded bg-cyan/15 px-1 text-[10px] font-bold uppercase tracking-wide text-cyan" title="Original poster">
              OP
            </span>
          )}
          {author?.level ? <span className="font-mono text-[11px] text-muted">Lv {author.level}</span> : null}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted">
          {showCollege && author?.college ? <span className="hidden sm:inline">{author.college} · </span> : null}
          <time dateTime={createdAt} title={fullTimestamp(createdAt)}>
            {timeAgo(createdAt)}
          </time>
          {isEdited ? ' · edited' : ''}
        </p>
      </div>
    </div>
  );
}

/**
 * Story attempt meter: one red dot per failed attempt, then a glowing green check.
 * Long journeys collapse into "+N".
 */
export function AttemptMeter({ attempts, solved = true, size = 'md', className }) {
  const fails = Math.max(0, attempts - (solved ? 1 : 0));
  const shown = Math.min(fails, size === 'sm' ? 6 : 9);
  const hidden = fails - shown;
  const dot = size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5';
  return (
    <motion.div
      role="img"
      aria-label={`${attempts} attempts: ${fails} failed${solved ? ', then solved' : ''}`}
      className={cn('flex items-center', size === 'sm' ? 'gap-1' : 'gap-1.5', className)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-10px' }}
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
    >
      {Array.from({ length: shown }, (_, i) => (
        <motion.span
          key={i}
          variants={{ hidden: { opacity: 0, scale: 0.2 }, show: { opacity: 1, scale: 1 } }}
          className={cn(dot, 'rounded-full bg-danger/75 shadow-[0_0_6px_rgba(255,77,109,0.45)]')}
        />
      ))}
      {hidden > 0 && (
        <motion.span variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="font-mono text-[11px] font-semibold text-danger-fg">
          +{hidden}
        </motion.span>
      )}
      {solved && (
        <motion.span
          variants={{ hidden: { opacity: 0, scale: 0, rotate: -90 }, show: { opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', bounce: 0.6 } } }}
          className={cn(
            'grid place-items-center rounded-full bg-success text-[#03140e] shadow-[0_0_14px_rgba(0,229,168,0.65)]',
            size === 'sm' ? 'h-3.5 w-3.5' : 'h-[18px] w-[18px]',
          )}
        >
          <Check size={size === 'sm' ? 9 : 12} strokeWidth={3.5} aria-hidden="true" />
        </motion.span>
      )}
    </motion.div>
  );
}

export function TagPicker({ value, onChange, max = LIMITS.tags, label = 'Tags' }) {
  const { communityTags = [] } = useMeta();
  const toggle = (tag) => {
    if (value.includes(tag)) onChange(value.filter((t) => t !== tag));
    else if (value.length < max) onChange([...value, tag]);
  };
  return (
    <fieldset>
      <legend className="label">
        {label} <span className="font-normal text-muted">(up to {max})</span>
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {communityTags.map((tag) => {
          const on = value.includes(tag);
          const disabled = !on && value.length >= max;
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={on}
              disabled={disabled}
              onClick={() => toggle(tag)}
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full border px-2.5 py-1 text-xs font-medium transition',
                on ? 'border-primary/60 bg-primary/15 text-primary-fg' : 'border-line bg-surface-2/60 text-muted hover:border-line-strong hover:text-fg',
                disabled && 'cursor-not-allowed opacity-40',
              )}
            >
              <Hash size={11} aria-hidden="true" />
              {tagLabel(tag)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
