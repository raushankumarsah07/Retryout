import { motion } from 'framer-motion';
import { ArrowRight, CalendarClock, CheckCircle2, Flame, PartyPopper, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { Chip, DifficultyBadge, EmptyState } from '../components/ui/Chip.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { cn, dueLabel, formatDate, pluralize } from '../lib/utils.js';

const STAGE_LABELS = ['Retry in 1 day', 'Retry in 3 days', 'Retry in 7 days'];

function QueueItem({ item, index }) {
  const stage = Math.min(item.stage || 0, STAGE_LABELS.length - 1);
  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.04 }}
      className={cn(
        'card card-hover flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5',
        item.due && 'border-warning/30',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <span
          className={cn(
            'grid h-11 w-11 shrink-0 place-items-center rounded-xl',
            item.due ? 'bg-warning/15 text-warning-fg' : 'bg-surface-2 text-muted',
          )}
        >
          <RotateCcw size={20} className={item.due ? 'animate-[spin_4s_linear_infinite]' : ''} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Chip>{item.kind === 'aptitude' ? 'Aptitude' : 'DSA'}</Chip>
            <DifficultyBadge difficulty={item.difficulty} />
            {item.topics?.slice(0, 3).map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
          <Link to={item.href} className="mt-1.5 block truncate font-display text-lg font-bold hover:text-primary-fg">
            {item.title}
          </Link>
          <p className="meta mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Flame size={12} className="text-warning" aria-hidden="true" />
              {pluralize(item.failCount || 1, 'failed attempt')}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock size={12} aria-hidden="true" />
              {dueLabel(item.nextRetryDate)} · scheduled {formatDate(item.nextRetryDate, { day: 'numeric', month: 'short' })}
            </span>
            <span>Stage {stage + 1}/3 · {STAGE_LABELS[stage]}</span>
          </p>
        </div>
      </div>
      <Button to={item.href} variant={item.due ? 'primary' : 'secondary'} className="shrink-0 self-start sm:self-center">
        {item.due ? 'Retry now' : 'Open'} <ArrowRight size={15} aria-hidden="true" />
      </Button>
    </motion.li>
  );
}

export default function RetryQueue() {
  usePageTitle('Retry Queue');
  const { user, isAuthed } = useAuth();
  const { data, loading, error } = useApi('/retry-queue', { enabled: isAuthed });
  const items = data?.items || [];
  const dueCount = data?.dueCount || 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">Spaced repetition</p>
        <h1 className="section-title mt-2">
          Retry <span className="text-gradient">Queue.</span>
        </h1>
        <p className="meta mt-2 max-w-2xl">
          Every problem you fail lands here and comes back after 1 day, then 3, then 7 — the moment you're most likely to actually learn it.
          {dueCount > 0 && <span className="ml-1 font-semibold text-warning-fg">{pluralize(dueCount, 'retry')} due right now.</span>}
        </p>
      </motion.header>

      {!isAuthed ? (
        <div className="card">
          <EmptyState
            icon={RotateCcw}
            title="Log in to see your Retry Queue"
            description="Failures you collect while practising build your personal comeback list."
            action={
              <div className="flex gap-2">
                <Button to="/login">Log in</Button>
                <Button to="/signup" variant="secondary">Sign up free</Button>
              </div>
            }
          />
        </div>
      ) : loading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading retry queue">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : error ? (
        <div className="card">
          <EmptyState icon={RotateCcw} title="Couldn't load your queue" description={error} action={<Button onClick={() => window.location.reload()}>Try again</Button>} />
        </div>
      ) : items.length === 0 ? (
        <div className="card border-success/25">
          <EmptyState
            icon={PartyPopper}
            title="Queue clear. Beautiful."
            description="Nothing is waiting on you. Go fail at something new — your future self will thank you for the data."
            action={
              <div className="flex gap-2">
                <Button to="/practice">Practice DSA</Button>
                <Button to="/aptitude/practice" variant="secondary">Practice aptitude</Button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          {dueCount > 0 && (
            <p className="mb-4 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning-fg">
              <CheckCircle2 size={16} aria-hidden="true" />
              {pluralize(dueCount, 'problem')} {dueCount === 1 ? 'is' : 'are'} due — these are the highest-value retries you can do today.
            </p>
          )}
          <ol className="space-y-3">
            {items.map((item, i) => (
              <QueueItem key={item.id} item={item} index={i} />
            ))}
          </ol>
          <p className="meta mt-6 text-center">
            Solving a queued problem clears it and feeds your Resilience Score — currently {formatNumberSafe(user?.resilienceScore)}.
          </p>
        </>
      )}
    </div>
  );
}

function formatNumberSafe(n) {
  return new Intl.NumberFormat('en-IN').format(n || 0);
}
