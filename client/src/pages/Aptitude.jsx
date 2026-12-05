import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  Flame,
  Hourglass,
  Lightbulb,
  LogIn,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  TimerOff,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { TestSetupModal } from '../components/aptitude/TestSetupModal.jsx';
import { TrackSwitcher } from '../components/practice/TrackSwitcher.jsx';
import { AnimatedCounter } from '../components/ui/AnimatedCounter.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/Chip.jsx';
import { ProgressBar, ProgressRing } from '../components/ui/ProgressRing.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { TiltCard } from '../components/ui/TiltCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useNow } from '../hooks/useNow.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { accuracyTone, topicMeta } from '../lib/aptitude.js';
import { cn, dueLabel, formatDuration, pluralize, timeAgo } from '../lib/utils.js';

const DIFF_DOT = { Easy: 'bg-success', Medium: 'bg-warning', Hard: 'bg-danger' };

function ActiveTestBanner({ test }) {
  const now = useNow(1000, !test.expired);
  const left = Math.max(0, Math.round((new Date(test.endsAt).getTime() - now) / 1000));
  const expired = test.expired || left <= 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'mt-6 flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between',
        expired ? 'border-warning/40 bg-warning/10' : 'border-primary/40 bg-primary/10',
      )}
      role="status"
    >
      <p className="flex items-center gap-3 text-[15px]">
        <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', expired ? 'bg-warning/20 text-warning' : 'bg-primary/20 text-primary-fg')}>
          {expired ? <TimerOff size={20} aria-hidden="true" /> : <Hourglass size={20} className="motion-safe:animate-pulse" aria-hidden="true" />}
        </span>
        {expired ? (
          <span>Time ran out on your last test. Your saved answers are ready to grade.</span>
        ) : (
          <span>
            Your {test.size}-question test is still running ·{' '}
            <span className="font-mono font-semibold text-primary-fg">{formatDuration(left)}</span> left
          </span>
        )}
      </p>
      <Button to={`/aptitude/test/${test.id}`} size="sm" variant={expired ? 'secondary' : 'primary'}>
        {expired ? 'See my score' : 'Resume test'} <ArrowRight size={15} aria-hidden="true" />
      </Button>
    </motion.div>
  );
}

function ModeCard({ icon: Icon, eyebrow, title, description, points, action, footnote, accent }) {
  return (
    <TiltCard className="card overflow-hidden p-6">
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-50 blur-3xl"
        style={{ background: `radial-gradient(circle, ${accent}55, transparent 70%)` }}
        aria-hidden="true"
      />
      <div className="relative">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${accent}, #22D3EE)` }}>
            <Icon size={24} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{eyebrow}</p>
            <h2 className="font-display text-[22px] font-bold leading-tight">{title}</h2>
          </div>
        </div>
        <p className="mt-3 text-[15px] text-muted">{description}</p>
        <ul className="mt-4 space-y-2 text-[14px]">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-2">
              <Check size={16} className="mt-0.5 shrink-0 text-success-fg" aria-hidden="true" /> {p}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {action}
          {footnote && <span className="meta">{footnote}</span>}
        </div>
      </div>
    </TiltCard>
  );
}

function TopicCard({ t, index }) {
  const { icon: Icon, color, blurb } = topicMeta(t.topic);
  const tone = accuracyTone(t.accuracy);
  return (
    <motion.li initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + index * 0.04, duration: 0.35 }}>
      <Link
        to={`/aptitude/practice?topic=${encodeURIComponent(t.topic)}`}
        className="card card-hover group flex h-full flex-col p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
        aria-label={`${t.topic}: ${t.solved} of ${t.total} solved${t.needsRetry ? `, ${t.needsRetry} to retry` : ''}`}
      >
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-110" style={{ background: `${color}1f`, color }}>
            <Icon size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[17px] font-semibold leading-tight">{t.topic}</h3>
            <p className="meta mt-0.5 line-clamp-1">{blurb}</p>
          </div>
          {t.needsRetry > 0 && (
            <span className="shrink-0 rounded-full border border-danger/30 bg-danger/10 px-2 py-0.5 text-[11px] font-semibold text-danger-fg">
              {t.needsRetry} to retry
            </span>
          )}
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-mono text-muted">
              {t.solved}/{t.total} solved
            </span>
            <span className={cn('font-medium', tone.className)}>{t.accuracy != null ? `${t.accuracy}% accuracy` : tone.label}</span>
          </div>
          <ProgressBar value={t.solved} max={t.total || 1} height={6} label={`${t.topic} solved`} />
        </div>
        <div className="mt-3 flex items-center gap-3 text-[11.5px] text-muted">
          {Object.entries(t.byDifficulty || {}).map(([d, n]) =>
            n ? (
              <span key={d} className="inline-flex items-center gap-1">
                <span className={cn('h-1.5 w-1.5 rounded-full', DIFF_DOT[d])} aria-hidden="true" /> {n} {d}
              </span>
            ) : null,
          )}
          <ArrowRight size={15} className="ml-auto text-primary-fg transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </div>
      </Link>
    </motion.li>
  );
}

function StatsCard({ data, isAuthed }) {
  if (!isAuthed) {
    return (
      <section className="card p-5">
        <h2 className="font-display text-base font-semibold">Your quant progress</h2>
        <p className="meta mt-2">Log in to track accuracy per topic, build a Retry Queue and take timed tests.</p>
        <Button to="/login?next=/aptitude" size="sm" variant="subtle" className="mt-3">
          <LogIn size={15} aria-hidden="true" /> Log in
        </Button>
      </section>
    );
  }
  const tiles = [
    { label: 'Accuracy', value: data.accuracy != null ? `${data.accuracy}%` : '–', icon: Target, accent: 'text-cyan' },
    { label: 'Comebacks', value: data.comebacks, icon: Flame, accent: 'text-warning' },
    { label: 'Tests taken', value: data.testsTaken, icon: Timer, accent: 'text-primary-fg' },
    { label: 'Best score', value: data.bestScore != null ? `${data.bestScore}%` : '–', icon: Trophy, accent: 'text-success-fg' },
  ];
  return (
    <section className="card p-5" aria-label="Your quant progress">
      <h2 className="font-display text-base font-semibold">Your quant progress</h2>
      <div className="mt-4 flex items-center gap-5">
        <ProgressRing value={data.solved} max={data.total || 1} size={108} stroke={9} label={`${data.solved} of ${data.total} solved`}>
          <div>
            <div className="font-mono text-2xl font-bold leading-none">
              <AnimatedCounter value={data.solved} />
            </div>
            <div className="mt-1 text-[11px] text-muted">of {data.total} solved</div>
          </div>
        </ProgressRing>
        <ul className="min-w-0 flex-1 space-y-1.5 text-[13px]">
          <li className="flex justify-between gap-2">
            <span className="text-muted">Answers</span>
            <span className="font-mono font-semibold">{data.attempts}</span>
          </li>
          <li className="flex justify-between gap-2">
            <span className="text-muted">Correct</span>
            <span className="font-mono font-semibold text-success-fg">{data.correct}</span>
          </li>
          <li className="flex justify-between gap-2">
            <span className="text-muted">Need a retry</span>
            <span className="font-mono font-semibold text-danger-fg">{data.needsRetry}</span>
          </li>
          <li className="flex justify-between gap-2">
            <span className="text-muted">Not started</span>
            <span className="font-mono font-semibold">{data.todo}</span>
          </li>
        </ul>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {tiles.map(({ label, value, icon: Icon, accent }) => (
          <div key={label} className="rounded-xl border border-line bg-surface-2/50 px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
              <Icon size={13} className={accent} aria-hidden="true" /> {label}
            </p>
            <p className="mt-0.5 font-mono text-[17px] font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function RetryQueueCard({ items }) {
  const due = items.filter((i) => i.due).length;
  return (
    <section className="card p-5" aria-labelledby="apt-retry-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="apt-retry-heading" className="flex items-center gap-2 font-display text-base font-semibold">
          <CalendarClock size={17} className="text-primary-fg" aria-hidden="true" /> Retry Queue
        </h2>
        {items.length > 0 && <span className="meta">{due ? `${due} due now` : pluralize(items.length, 'waiting', 'waiting')}</span>}
      </div>
      {items.length ? (
        <>
          <ul className="mt-3 space-y-2">
            {items.slice(0, 4).map((item) => {
              const { icon: Icon, color } = topicMeta(item.topic);
              return (
                <li key={item.id}>
                  <Link
                    to={`/aptitude/practice?status=needs-retry&q=${item.questionId}`}
                    className="group flex gap-3 rounded-xl border border-line bg-surface-2/40 p-2.5 transition-colors hover:border-line-strong hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  >
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `${color}1f`, color }}>
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[13px] leading-snug">{item.preview.replace(/[*_`#>]/g, '')}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px]">
                        <span className={cn('font-semibold', item.due ? 'text-warning-fg' : 'text-muted')}>{dueLabel(item.nextRetryDate)}</span>
                        <span className="text-muted">· missed {pluralize(item.failCount, 'time')}</span>
                      </span>
                    </span>
                    <RotateCcw size={15} className="mt-1 shrink-0 text-muted transition-transform duration-500 group-hover:-rotate-[360deg] group-hover:text-primary-fg" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Button to="/aptitude/practice?status=needs-retry" variant={due ? 'primary' : 'subtle'} size="sm" className="mt-3 w-full">
            <RotateCcw size={15} aria-hidden="true" /> {due ? 'Retry due questions' : 'Review them early'}
          </Button>
        </>
      ) : (
        <p className="meta mt-2.5">Nothing to retry yet. Wrong answers land here automatically and come back after 1, 3 and 7 days.</p>
      )}
    </section>
  );
}

function RecentTests({ tests }) {
  if (!tests.length) return null;
  return (
    <section className="card p-5" aria-labelledby="recent-tests-heading">
      <h2 id="recent-tests-heading" className="flex items-center gap-2 font-display text-base font-semibold">
        <BarChart3 size={17} className="text-cyan" aria-hidden="true" /> Recent tests
      </h2>
      <ul className="mt-3 space-y-1.5">
        {tests.map((t) => {
          const tone = accuracyTone(t.score);
          return (
            <li key={t.id}>
              <Link to={`/aptitude/test/${t.id}`} className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-2">
                <ProgressRing value={t.score} max={100} size={40} stroke={4} colors={[tone.color, tone.color]} label={`Score ${t.score}%`}>
                  <span className="font-mono text-[10.5px] font-semibold">{t.score}</span>
                </ProgressRing>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-medium">
                    {t.correctCount}/{t.size} correct
                  </span>
                  <span className="meta block">
                    {timeAgo(t.submittedAt)} · {formatDuration(t.timeUsedSec)}
                  </span>
                </span>
                {t.xpEarned > 0 && <span className="font-mono text-xs font-semibold text-primary-fg">+{t.xpEarned} XP</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function HubSkeleton() {
  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-hidden="true">
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="space-y-5">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    </div>
  );
}

export default function Aptitude() {
  usePageTitle('Quant Aptitude');
  const { user, isAuthed } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, loading, error, reload } = useApi('/aptitude/summary', { deps: [user?.id || null] });
  const [setupOpen, setSetupOpen] = useState(() => params.get('newTest') === '1');

  const openSetup = () => {
    if (!isAuthed) {
      navigate(`/login?next=${encodeURIComponent('/aptitude?newTest=1')}`);
      return;
    }
    setSetupOpen(true);
  };
  const closeSetup = () => {
    setSetupOpen(false);
    if (params.has('newTest')) {
      params.delete('newTest');
      setParams(params, { replace: true });
    }
  };

  const weakest = data?.byTopic?.filter((t) => t.accuracy != null).sort((a, b) => a.accuracy - b.accuracy)[0];

  return (
    <div className="mx-auto w-full max-w-none px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">Quant Aptitude</p>
          <h1 className="mt-2 font-display text-[32px] font-bold leading-tight sm:text-[40px]">
            Sharpen your <span className="text-gradient">quant speed</span>
          </h1>
          <p className="mt-2 max-w-2xl text-muted">
            {data ? `${data.total} original questions` : 'Original questions'} across 9 placement topics. Every answer teaches you the shortcut, and every miss comes back as a retry.
          </p>
        </div>
        <TrackSwitcher className="self-start lg:self-auto" />
      </header>

      {data?.activeTest && <ActiveTestBanner test={data.activeTest} />}

      {loading && !data ? (
        <HubSkeleton />
      ) : error && !data ? (
        <EmptyState
          className="card mt-8"
          icon={RefreshCw}
          title="Could not load aptitude practice"
          description={error}
          action={
            <Button onClick={reload} variant="secondary">
              <RefreshCw size={15} aria-hidden="true" /> Retry
            </Button>
          }
        />
      ) : data ? (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-8">
            <div className="grid gap-4 md:grid-cols-2">
              <ModeCard
                icon={Lightbulb}
                eyebrow="Untimed"
                title="Practice mode"
                accent="#7C5CFF"
                description="Go at your own pace with instant feedback after every answer."
                points={['Step-by-step explanation and exam shortcut', 'Wrong answers join your Retry Queue', 'Optional target-time ring per question']}
                action={
                  <Button to="/aptitude/practice">
                    Start practising <ArrowRight size={16} aria-hidden="true" />
                  </Button>
                }
                footnote={isAuthed ? `${data.todo} new to you` : `${data.total} questions`}
              />
              <ModeCard
                icon={Timer}
                eyebrow="Timed"
                title="Test mode"
                accent="#00C2A8"
                description="A placement-style paper of 10 or 20 questions against the clock."
                points={['Countdown timer with autosave', 'Score report with per-topic chart', 'Misses become retries automatically']}
                action={
                  <Button onClick={openSetup} variant="secondary">
                    <Sparkles size={16} aria-hidden="true" /> Start a timed test
                  </Button>
                }
                footnote={data.bestScore != null ? `Best score ${data.bestScore}%` : 'No tests yet'}
              />
            </div>

            <section aria-labelledby="topics-heading">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 id="topics-heading" className="font-display text-2xl font-bold">
                    Topics
                  </h2>
                  <p className="meta mt-0.5">Pick a topic to practise. Accuracy updates after every answer.</p>
                </div>
                {weakest && weakest.accuracy < 70 && (
                  <Link to={`/aptitude/practice?topic=${encodeURIComponent(weakest.topic)}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-warning-fg hover:underline">
                    <Target size={14} aria-hidden="true" /> Weakest: {weakest.topic} ({weakest.accuracy}%)
                  </Link>
                )}
              </div>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {data.byTopic.map((t, i) => (
                  <TopicCard key={t.topic} t={t} index={i} />
                ))}
              </ul>
            </section>
          </div>

          <aside className="space-y-5" aria-label="Your aptitude progress">
            <StatsCard data={data} isAuthed={isAuthed} />
            {isAuthed && <RetryQueueCard items={data.retryQueue} />}
            {isAuthed && <RecentTests tests={data.recentTests} />}
            {isAuthed && data.retryQueue.length === 0 && data.attempts === 0 && (
              <div className="card p-5">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Lightbulb size={16} className="text-warning" aria-hidden="true" /> Where to start
                </p>
                <p className="meta mt-2">Start with an Easy question in any topic. Wrong answers are welcome here: they come back as retries worth bonus XP.</p>
              </div>
            )}
          </aside>
        </div>
      ) : null}

      <TestSetupModal open={setupOpen} onClose={closeSetup} activeTest={data?.activeTest} />
    </div>
  );
}
