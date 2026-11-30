import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  Flame,
  ListChecks,
  MessageCircleQuestion,
  Minus,
  RotateCcw,
  Sparkles,
  Target,
  TimerOff,
  TrendingDown,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { accuracyTone } from '../../lib/aptitude.js';
import { celebrate } from '../../lib/confetti.js';
import { cn, formatDate, formatDuration, pluralize } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { DifficultyBadge, EmptyState } from '../ui/Chip.jsx';
import { AnimatedCounter } from '../ui/AnimatedCounter.jsx';
import { ProgressRing } from '../ui/ProgressRing.jsx';
import { Tabs } from '../ui/Tabs.jsx';
import { ExplanationPanel } from './ExplanationPanel.jsx';
import { QuestionCard, TopicTag } from './QuestionCard.jsx';
import { TopicAccuracyChart } from './TopicAccuracyChart.jsx';

function scoreBand(score) {
  if (score >= 90) return { title: 'Outstanding!', line: 'That clears most placement aptitude cut-offs. Keep the edge sharp.', colors: ['#00E5A8', '#22D3EE'] };
  if (score >= 70) return { title: 'Placement ready', line: 'Strong round. Clear the few misses below and you are in great shape.', colors: ['#00E5A8', '#22D3EE'] };
  if (score >= 50) return { title: 'Solid base', line: 'A few more retries on your weak topics and this becomes a 70+.', colors: ['#FFB020', '#22D3EE'] };
  if (score >= 30) return { title: 'Good start', line: 'Every miss below is now a retry. That is exactly how scores climb.', colors: ['#FFB020', '#FF7A45'] };
  return { title: 'Every test is data', line: 'This score is a map of what to practise next. Start with your Retry Queue.', colors: ['#FF4D6D', '#7C5CFF'] };
}

function StatTile({ icon: Icon, label, value, accent, sub }) {
  return (
    <div className="rounded-xl border border-line bg-surface/60 px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <Icon size={14} className={accent} aria-hidden="true" /> {label}
      </p>
      <p className="mt-1 font-mono text-[19px] font-semibold leading-none">{value}</p>
      {sub && <p className="mt-1 text-[11.5px] text-muted">{sub}</p>}
    </div>
  );
}

function ScoreHero({ report, extra }) {
  const band = scoreBand(report.score);
  const xp = extra.rewards?.xpGained ?? report.xpEarned ?? 0;
  return (
    <section className="card relative overflow-hidden p-5 sm:p-7" aria-label="Score">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
        style={{ background: `radial-gradient(circle, ${band.colors[0]}55, transparent 70%)` }}
        aria-hidden="true"
      />
      <div className="relative flex flex-col items-center gap-6 md:flex-row md:items-center md:gap-8">
        <ProgressRing value={report.score} max={100} size={164} stroke={13} colors={band.colors} label={`Score ${report.score} percent`}>
          <div className="text-center leading-none">
            <p className="font-display text-[44px] font-bold">
              <AnimatedCounter value={report.score} />
              <span className="text-2xl text-muted">%</span>
            </p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">score</p>
          </div>
        </ProgressRing>

        <div className="w-full min-w-0 text-center md:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">
            {report.size}-question test · {formatDate(report.submittedAt || report.startedAt)}
          </p>
          <h2 className="mt-1.5 font-display text-[30px] font-bold leading-tight sm:text-[34px]">{band.title}</h2>
          <p className="mt-1 text-[15px] text-muted">{band.line}</p>

          {(extra.late || extra.autoSubmitted) && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-xl border border-warning/35 bg-warning/10 px-3 py-1.5 text-[13px]">
              <TimerOff size={15} className="text-warning" aria-hidden="true" /> Time ran out, so we graded the answers saved before the deadline.
            </p>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <StatTile icon={Check} label="Correct" value={`${report.correctCount}/${report.size}`} accent="text-success-fg" />
            <StatTile icon={X} label="Wrong" value={report.wrongCount} accent="text-danger-fg" />
            <StatTile icon={Minus} label="Skipped" value={report.skippedCount} accent="text-muted" />
            <StatTile icon={Clock} label="Time used" value={formatDuration(report.timeUsedSec)} accent="text-cyan" sub={`of ${formatDuration(report.durationSec)}`} />
            <StatTile icon={Sparkles} label="XP earned" value={`+${xp}`} accent="text-primary-fg" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Insights({ perTopic }) {
  const tried = perTopic.filter((t) => t.total > 0);
  if (!tried.length) return null;
  const sorted = [...tried].sort((a, b) => b.accuracy - a.accuracy || b.total - a.total);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const items = [{ kind: 'best', topic: best }];
  if (sorted.length > 1 && worst.accuracy < best.accuracy) items.push({ kind: 'worst', topic: worst });

  return (
    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
      {items.map(({ kind, topic }) => {
        const tone = accuracyTone(topic.accuracy);
        const Icon = kind === 'best' ? TrendingUp : TrendingDown;
        return (
          <div key={kind} className="rounded-xl border border-line bg-surface/60 p-3.5">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-muted">
              <Icon size={14} style={{ color: tone.color }} aria-hidden="true" /> {kind === 'best' ? 'Strongest topic' : 'Focus next'}
            </p>
            <p className="mt-1 font-display text-lg font-semibold">{topic.topic}</p>
            <p className="meta">
              {topic.correct} of {topic.total} correct · <span style={{ color: tone.color }}>{topic.accuracy}%</span>
            </p>
            {kind === 'worst' && (
              <Button to={`/aptitude/practice?topic=${encodeURIComponent(topic.topic)}`} variant="subtle" size="xs" className="mt-2.5">
                Practise {topic.topic} <ArrowRight size={13} aria-hidden="true" />
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ReviewItem({ item, index, open, onToggle, onAskBuddy }) {
  const state = item.skipped ? 'skipped' : item.isCorrect ? 'correct' : 'wrong';
  const markers = {
    correct: { icon: Check, className: 'bg-success text-[#03140e]' },
    wrong: { icon: X, className: 'bg-danger text-white' },
    skipped: { icon: Minus, className: 'bg-surface-2 text-muted border border-line-strong' },
  };
  const { icon: Icon, className } = markers[state];
  const panelId = `review-${item.id}`;

  return (
    <li className={cn('rounded-2xl border transition-colors', open ? 'border-line-strong bg-surface/70' : 'border-line bg-surface/40 hover:border-line-strong')}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-start gap-3 rounded-2xl p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 sm:items-center sm:p-4"
      >
        <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg', className)} aria-hidden="true">
          <Icon size={16} strokeWidth={3} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px] font-semibold text-muted">Q{index + 1}</span>
            <TopicTag topic={item.topic} />
            <DifficultyBadge difficulty={item.difficulty} />
            <span className="sr-only">{state}</span>
          </span>
          {!open && <span className="mt-1.5 line-clamp-1 text-[14.5px] text-fg/90">{item.question.replace(/[*_`#>]/g, '')}</span>}
        </span>
        <span className="hidden shrink-0 text-right sm:block">
          <span className="block font-mono text-[13px]">
            {item.skipped ? (
              <span className="text-muted">skipped</span>
            ) : (
              <span className={item.isCorrect ? 'text-success-fg' : 'text-danger-fg'}>{item.yourAnswer}</span>
            )}
            {!item.isCorrect && <span className="text-muted"> → </span>}
            {!item.isCorrect && <span className="text-success-fg">{item.correctAnswer}</span>}
          </span>
          <span className="meta block">{formatDuration(item.timeTaken)} spent</span>
        </span>
        <ChevronDown size={18} className={cn('mt-1 shrink-0 text-muted transition-transform sm:mt-0', open && 'rotate-180')} aria-hidden="true" />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-4 border-t border-line px-3.5 pb-4 pt-4 sm:px-4">
              <QuestionCard
                bare
                locked
                keyboard={false}
                autoFocus={false}
                question={item}
                value={item.yourAnswer}
                onChange={() => {}}
                result={{ isCorrect: item.isCorrect, yourAnswer: item.yourAnswer, correctAnswer: item.correctAnswer }}
                label={`Question ${index + 1}`}
              />
              <ExplanationPanel solution={item} delay={0} />
              {!item.isCorrect && (
                <Button variant="ghost" size="sm" onClick={() => onAskBuddy(item, index)}>
                  <MessageCircleQuestion size={15} aria-hidden="true" /> Ask Retry Buddy about this one
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function ReviewList({ questions, onAskBuddy }) {
  const counts = useMemo(
    () => ({
      all: questions.length,
      wrong: questions.filter((q) => !q.skipped && !q.isCorrect).length,
      skipped: questions.filter((q) => q.skipped).length,
      correct: questions.filter((q) => q.isCorrect).length,
    }),
    [questions],
  );
  const [filter, setFilter] = useState(counts.wrong ? 'wrong' : 'all');
  const [openId, setOpenId] = useState(null);
  const visible = questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => filter === 'all' || (filter === 'wrong' ? !q.skipped && !q.isCorrect : filter === 'skipped' ? q.skipped : q.isCorrect));

  return (
    <section className="card p-4 sm:p-6" aria-labelledby="review-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="review-heading" className="flex items-center gap-2 font-display text-xl font-semibold">
          <ListChecks size={20} className="text-primary-fg" aria-hidden="true" /> Review every question
        </h2>
        <Tabs
          size="sm"
          ariaLabel="Filter questions"
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setOpenId(null);
          }}
          tabs={[
            { id: 'all', label: 'All' },
            { id: 'wrong', label: 'Wrong', count: counts.wrong },
            { id: 'skipped', label: 'Skipped', count: counts.skipped },
            { id: 'correct', label: 'Correct', count: counts.correct },
          ]}
        />
      </div>
      {visible.length ? (
        <ul className="mt-4 space-y-2.5">
          {visible.map(({ q, i }) => (
            <ReviewItem key={q.id} item={q} index={i} open={openId === q.id} onToggle={() => setOpenId((id) => (id === q.id ? null : q.id))} onAskBuddy={onAskBuddy} />
          ))}
        </ul>
      ) : (
        <EmptyState
          className="mt-4"
          icon={filter === 'wrong' ? Trophy : ListChecks}
          title={filter === 'wrong' ? 'No wrong answers. Flawless!' : 'Nothing here'}
          description={filter === 'skipped' ? 'You attempted every question.' : 'Try another filter.'}
        />
      )}
    </section>
  );
}

/**
 * Score report for a finished test.
 * extra = { rewards, queued, comebacks, late, autoSubmitted, fresh } from the submit response.
 */
export function TestReport({ report, extra = {}, onNewTest, onAskBuddy }) {
  const queued = extra.queued ?? report.wrongCount;
  const perTopic = report.perTopic || [];

  useEffect(() => {
    if (!extra.fresh || report.score < 80) return undefined;
    const t = setTimeout(() => celebrate({ intensity: report.score === 100 ? 1.4 : 1 }), 350);
    return () => clearTimeout(t);
  }, [extra.fresh, report.score]);

  return (
    <div className="space-y-6">
      <ScoreHero report={report} extra={extra} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="card p-4 sm:p-6" aria-labelledby="topic-analysis">
          <h2 id="topic-analysis" className="flex items-center gap-2 font-display text-xl font-semibold">
            <Target size={20} className="text-cyan" aria-hidden="true" /> Per-topic analysis
          </h2>
          <p className="meta mt-1">Accuracy for each topic in this paper. Hover a bar for details.</p>
          <div className="mt-4">
            <TopicAccuracyChart data={perTopic} />
          </div>
          <Insights perTopic={perTopic} />
        </section>

        <aside className="space-y-4">
          <section className="card relative overflow-hidden p-5" aria-label="Retry Queue">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/20 blur-2xl" aria-hidden="true" />
            <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-primary-fg">
              <CalendarClock size={15} aria-hidden="true" /> Retry Queue
            </p>
            {queued > 0 ? (
              <>
                <p className="mt-2 font-display text-lg font-semibold leading-snug">
                  {pluralize(queued, 'missed question')} joined your Retry Queue.
                </p>
                <p className="meta mt-1">Review them in 1 day, then 3 and 7. Each comeback earns bonus XP and Resilience.</p>
                <Button to="/aptitude/practice?status=needs-retry" className="mt-4 w-full">
                  <RotateCcw size={16} aria-hidden="true" /> Retry my misses
                </Button>
              </>
            ) : (
              <p className="mt-2 text-[15px]">No wrong answers to queue. Skipped questions can be practised anytime.</p>
            )}
            {extra.comebacks > 0 && (
              <p className="mt-3 flex items-start gap-2 rounded-xl border border-warning/35 bg-warning/10 px-3 py-2 text-[13px]">
                <Flame size={15} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
                {pluralize(extra.comebacks, 'comeback')} in this test: questions you once missed, now solved.
              </p>
            )}
          </section>

          {extra.rewards?.breakdown?.length > 0 && (
            <section className="card p-5" aria-label="XP breakdown">
              <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-muted">
                <Sparkles size={15} className="text-primary-fg" aria-hidden="true" /> XP breakdown
              </p>
              <ul className="mt-2.5 space-y-1.5 text-[14px]">
                {extra.rewards.breakdown.map((b) => (
                  <li key={b.label} className="flex items-center justify-between gap-3">
                    <span className="text-muted">{b.label}</span>
                    <span className="font-mono font-semibold text-primary-fg">+{b.xp}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="flex flex-col gap-2.5">
            {onNewTest && (
              <Button variant="secondary" onClick={onNewTest}>
                <Trophy size={16} aria-hidden="true" /> Take another test
              </Button>
            )}
            <Button variant="ghost" to="/aptitude">
              Back to Aptitude
            </Button>
          </div>
        </aside>
      </div>

      <ReviewList questions={report.questions || []} onAskBuddy={onAskBuddy} />
    </div>
  );
}
