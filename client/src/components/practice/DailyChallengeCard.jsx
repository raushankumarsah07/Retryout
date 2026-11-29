import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, CheckCircle2, Flame, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { Chip, DifficultyBadge } from '../ui/Chip.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';

function useCountdown(ms) {
  const [target] = useState(() => Date.now() + (ms || 0));
  const [left, setLeft] = useState(ms || 0);
  useEffect(() => {
    if (!ms) return undefined;
    const t = setInterval(() => setLeft(Math.max(0, target - Date.now())), 1000);
    return () => clearInterval(t);
  }, [ms, target]);
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function Countdown({ ms }) {
  const label = useCountdown(ms);
  return (
    <span className="font-mono tabular-nums" aria-label={`Resets in ${label}`}>
      {label}
    </span>
  );
}

/** "Daily Challenge" card: same problem for everyone, bonus XP once a day. */
export function DailyChallengeCard({ daily, loading, className }) {
  if (loading) {
    return (
      <div className={cn('card p-5', className)} aria-hidden="true">
        <Skeleton className="mb-3 h-4 w-32" />
        <Skeleton className="mb-3 h-7 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    );
  }
  if (!daily?.problem) return null;
  const { problem, completedToday, bonusXp, resetsInMs } = daily;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'card group relative overflow-hidden p-5 sm:p-6',
        completedToday ? 'border-success/30' : 'border-warning/25',
        className,
      )}
      aria-labelledby="daily-title"
    >
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-60 blur-3xl transition-opacity group-hover:opacity-90"
        style={{
          background: completedToday
            ? 'radial-gradient(circle, rgba(0,229,168,0.35), transparent 65%)'
            : 'radial-gradient(circle, rgba(255,176,32,0.35), transparent 65%)',
        }}
        aria-hidden="true"
      />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 text-warning-fg">
              <Flame size={15} className="animate-flicker" aria-hidden="true" />
              Daily Challenge
            </span>
            <span className="inline-flex items-center gap-1 text-muted normal-case tracking-normal">
              <CalendarDays size={13} aria-hidden="true" />
              Resets in <Countdown ms={resetsInMs} />
            </span>
          </div>
          <h3 id="daily-title" className="mt-2 truncate font-display text-xl font-bold sm:text-2xl">
            {problem.title}
          </h3>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <DifficultyBadge difficulty={problem.difficulty} />
            {problem.topics?.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
            {problem.acceptance != null && <span className="meta">{problem.acceptance}% acceptance</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          {completedToday ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-sm font-semibold text-success-fg">
              <CheckCircle2 size={16} aria-hidden="true" /> Completed today
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-sm font-semibold text-warning-fg">
              <Zap size={15} aria-hidden="true" /> +{bonusXp} bonus XP
            </span>
          )}
          <Button to={`/problems/${problem.slug}`} variant={completedToday ? 'secondary' : 'primary'} className="group/btn">
            {completedToday ? 'Solve again' : 'Take the challenge'}
            <ArrowRight size={16} className="transition-transform group-hover/btn:translate-x-0.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
