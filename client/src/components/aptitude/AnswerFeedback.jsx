import { motion } from 'framer-motion';
import { ArrowRight, BookOpenCheck, CalendarClock, Check, Flame, MessageCircleQuestion, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { burstFrom, celebrate } from '../../lib/confetti.js';
import { cn, dueLabel, pluralize } from '../../lib/utils.js';
import { retryMessage } from '../../lib/verdicts.js';
import { RetryButton } from '../coding/RetryButton.jsx';
import { Button } from '../ui/Button.jsx';
import { ExplanationPanel } from './ExplanationPanel.jsx';

function Rings() {
  return (
    <div className="pointer-events-none absolute left-11 top-11 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
      {[0, 0.18, 0.36].map((delay) => (
        <motion.span
          key={delay}
          className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-success"
          initial={{ scale: 0.3, opacity: 0.9 }}
          animate={{ scale: 4, opacity: 0 }}
          transition={{ duration: 1.25, delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

const CORRECT_COPY = {
  solved: { title: 'Correct!', line: () => 'Clean solve. Lock in the method below so it sticks.' },
  comeback: {
    title: 'Comeback!',
    line: (r) => `You missed this ${pluralize(r.clearedRetry?.failCount || 1, 'time')} before and nailed it today. That is the retry culture.`,
  },
  scheduled: {
    title: 'Correct!',
    line: (r) =>
      `Locked in. Your spaced review is ${r.retry?.nextRetryDate ? lowerFirst(dueLabel(r.retry.nextRetryDate)) : 'coming up'}. Nail it again then to clear it from your Retry Queue and earn the comeback bonus.`,
  },
  repeat: { title: 'Correct again', line: () => 'You solved this one before, so there is no new XP, but recall practice still counts.' },
};

function CorrectFeedback({ result, onNext, nextLabel }) {
  const ref = useRef(null);
  const copy = CORRECT_COPY[result.outcome] || CORRECT_COPY.solved;
  const big = result.outcome === 'comeback';
  const xp = result.rewards?.xpGained || 0;
  const resilience = result.rewards?.resilienceGained || 0;

  useEffect(() => {
    const t = setTimeout(() => {
      burstFrom(ref.current, big ? 80 : 45);
      if (big) celebrate({ intensity: 1 });
    }, 80);
    return () => clearTimeout(t);
  }, [big]);

  return (
    <motion.section
      ref={ref}
      initial={{ opacity: 0, scale: 0.97, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="relative overflow-hidden rounded-2xl border border-success/40 p-5"
      style={{ background: 'radial-gradient(120% 140% at 0% 0%, rgba(0,229,168,0.15), rgba(0,229,168,0.03) 55%, transparent)' }}
      aria-live="polite"
    >
      <Rings />
      <div className="relative flex items-center gap-4">
        <motion.div
          initial={{ scale: 0, rotate: -120 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 14 }}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-success text-[#03140e] shadow-[0_0_30px_rgba(0,229,168,0.55)]"
        >
          {big ? <Flame size={26} strokeWidth={2.6} aria-hidden="true" /> : <Check size={28} strokeWidth={3} aria-hidden="true" />}
        </motion.div>
        <div className="min-w-0">
          <h2 className="font-display text-[26px] font-bold leading-none text-success-fg">{copy.title}</h2>
          <p className="meta mt-1.5">
            Attempt #{result.attemptNumber}
            {xp > 0 && <span className="ml-2 font-semibold text-primary-fg">+{xp} XP</span>}
            {resilience > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 font-semibold text-success-fg">
                <ShieldCheck size={13} aria-hidden="true" /> Resilience +{resilience}
              </span>
            )}
          </p>
        </div>
      </div>
      <p className="relative mt-3 text-[15px] leading-relaxed">{copy.line(result)}</p>
      {result.rewards?.breakdown?.length > 0 && (
        <p className="meta relative mt-1.5 flex items-center gap-1.5">
          <Sparkles size={13} className="text-primary-fg" aria-hidden="true" />
          {result.rewards.breakdown.map((b) => `${b.label} +${b.xp}`).join(' · ')}
        </p>
      )}
      {onNext && (
        <div className="relative mt-4">
          <Button onClick={onNext} autoFocus>
            {nextLabel} <ArrowRight size={16} aria-hidden="true" />
          </Button>
        </div>
      )}
    </motion.section>
  );
}

function WrongFeedback({ result, onRetry, onNext, nextLabel, onShowSteps, stepsLoading, stepsShown, onWhyFail }) {
  const retry = result.retry;
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, x: [0, -14, 12, -9, 7, -4, 2, 0] }}
      transition={{ opacity: { duration: 0.2 }, y: { duration: 0.2 }, x: { duration: 0.6, delay: 0.05, ease: 'easeInOut' } }}
      className="relative overflow-hidden rounded-2xl border border-danger/40 p-5"
      style={{ background: 'radial-gradient(120% 140% at 0% 0%, rgba(255,77,109,0.13), transparent 60%)' }}
      aria-live="polite"
    >
      <div className="flex items-center gap-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-danger/15 text-danger-fg">
          <X size={26} strokeWidth={2.6} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-[26px] font-bold leading-none text-danger-fg">Not quite</h2>
          <p className="meta mt-1.5">
            You answered <span className="font-mono font-semibold text-fg">{result.yourAnswer}</span> · Attempt #{result.attemptNumber}
          </p>
        </div>
      </div>

      <p className="mt-4 font-display text-[19px] font-semibold leading-snug">{retryMessage(result.attemptNumber)}</p>

      {retry && (
        <motion.p
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2 text-[13.5px]"
        >
          <CalendarClock size={16} className="text-primary-fg" aria-hidden="true" />
          <span>
            {result.addedToQueue ? 'Added to your Retry Queue.' : 'Back to day 1 in your Retry Queue.'}{' '}
            <span className="font-semibold">Spaced review {lowerFirst(dueLabel(retry.nextRetryDate))}</span>
            <span className="text-muted"> (then 3 and 7 days)</span>
          </span>
        </motion.p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <RetryButton onClick={onRetry} autoFocus />
        {!stepsShown && (
          <Button variant="secondary" onClick={onShowSteps} loading={stepsLoading}>
            <BookOpenCheck size={16} aria-hidden="true" /> Show the steps
          </Button>
        )}
        <Button variant="ghost" onClick={onWhyFail}>
          <MessageCircleQuestion size={16} aria-hidden="true" /> Why did I fail?
        </Button>
        {onNext && (
          <Button variant="ghost" onClick={onNext} className="sm:ml-auto">
            {nextLabel} <ArrowRight size={16} aria-hidden="true" />
          </Button>
        )}
      </div>
    </motion.section>
  );
}

/** Practice-mode feedback after checking an answer. */
export function AnswerFeedback({ result, solution, className, nextLabel = 'Next question', ...handlers }) {
  if (!result) return null;
  const shown = result.solution || solution;
  return (
    <div className={cn('space-y-4', className)}>
      {result.isCorrect ? (
        <CorrectFeedback result={result} onNext={handlers.onNext} nextLabel={nextLabel} />
      ) : (
        <WrongFeedback result={result} nextLabel={nextLabel} stepsShown={Boolean(shown)} {...handlers} />
      )}
      {shown && <ExplanationPanel solution={shown} />}
    </div>
  );
}
