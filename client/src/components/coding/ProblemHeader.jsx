import { Bot, ChevronLeft, ChevronRight, LayoutList } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils.js';
import { STATUS_META } from '../practice/StatusIcon.jsx';
import { DifficultyBadge } from '../ui/Chip.jsx';
import { AttemptCounter } from './AttemptCounter.jsx';

function NavArrow({ to, title, children }) {
  const cls = 'grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition';
  if (!to) {
    return (
      <span className={cn(cls, 'opacity-40')} aria-hidden="true">
        {children}
      </span>
    );
  }
  return (
    <Link to={to} className={cn(cls, 'hover:border-line-strong hover:bg-surface-2 hover:text-fg')} aria-label={title} title={title}>
      {children}
    </Link>
  );
}

export function ProblemHeader({ problem, progress, attempt, onAskBuddy, className }) {
  const status = progress?.status || 'todo';
  const meta = STATUS_META[status] || STATUS_META.todo;
  const StatusGlyph = meta.icon;

  return (
    <div className={cn('flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2 sm:px-4', className)}>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Link
          to="/practice"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[13px] font-semibold text-muted transition hover:border-line-strong hover:bg-surface-2 hover:text-fg"
        >
          <LayoutList size={15} aria-hidden="true" /> <span className="hidden sm:inline">Problems</span>
        </Link>
        <NavArrow to={problem.prev ? `/problems/${problem.prev.slug}` : null} title={problem.prev ? `Previous: ${problem.prev.title}` : ''}>
          <ChevronLeft size={16} />
        </NavArrow>
        <NavArrow to={problem.next ? `/problems/${problem.next.slug}` : null} title={problem.next ? `Next: ${problem.next.title}` : ''}>
          <ChevronRight size={16} />
        </NavArrow>
        <p className="ml-1 hidden min-w-0 truncate font-display text-[15px] font-semibold md:block" title={problem.title}>
          {problem.title}
        </p>
        <span className="hidden shrink-0 sm:inline-flex">
          <DifficultyBadge difficulty={problem.difficulty} />
        </span>
        {progress && (
          <span className={cn('hidden shrink-0 items-center gap-1 text-[12.5px] font-semibold lg:inline-flex', meta.className)}>
            <StatusGlyph size={14} aria-hidden="true" /> {meta.label}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {progress && (
          <AttemptCounter
            attempt={attempt}
            failed={progress.failedAttempts || 0}
            solved={progress.solved}
            solvedOn={progress.solvedOnAttempt}
          />
        )}
        <button
          type="button"
          onClick={onAskBuddy}
          className="group inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 text-[13px] font-semibold text-primary-fg transition hover:bg-primary/20"
        >
          <Bot size={15} aria-hidden="true" className="transition-transform group-hover:-rotate-12" />
          <span className="hidden sm:inline">Ask Retry Buddy</span>
          <span className="sm:hidden">Buddy</span>
        </button>
      </div>
    </div>
  );
}
