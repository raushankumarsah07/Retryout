import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  Check,
  Code2,
  Cpu,
  Flame,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { burstFrom, celebrate } from '../../lib/confetti.js';
import { cn, dueLabel, pluralize } from '../../lib/utils.js';
import { formatMemory, formatRuntime, retryMessage, verdictTip } from '../../lib/verdicts.js';
import { Button } from '../ui/Button.jsx';
import { RetryButton } from './RetryButton.jsx';

function Stat({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-xl border border-line bg-surface/60 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <Icon size={13} aria-hidden="true" className={accent} /> {label}
      </p>
      <p className="mt-0.5 font-mono text-[15px] font-semibold">{value}</p>
    </div>
  );
}

function BurstRings() {
  return (
    <div className="pointer-events-none absolute left-9 top-9 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
      {[0, 0.18, 0.36].map((delay) => (
        <motion.span
          key={delay}
          className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-success"
          initial={{ scale: 0.3, opacity: 0.9 }}
          animate={{ scale: 4.2, opacity: 0 }}
          transition={{ duration: 1.3, delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

function AcceptedCard({ payload, onNext, nextProblem, onShareStory, onViewSolution }) {
  const ref = useRef(null);
  const { result, rewards, comeback, firstSolve, submission } = payload;
  const failedBefore = Math.max(0, (submission?.attemptNumber || 1) - 1);

  useEffect(() => {
    const t = setTimeout(() => {
      burstFrom(ref.current, 70);
      if (comeback || firstSolve) celebrate({ intensity: 1.1 });
    }, 120);
    return () => clearTimeout(t);
  }, [comeback, firstSolve]);

  return (
    <motion.section
      ref={ref}
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="relative overflow-hidden rounded-2xl border border-success/40 p-5"
      style={{ background: 'radial-gradient(120% 140% at 0% 0%, rgba(0,229,168,0.16), rgba(0,229,168,0.03) 55%, transparent)' }}
      aria-live="polite"
    >
      <BurstRings />
      <div className="relative flex items-center gap-4">
        <motion.div
          initial={{ scale: 0, rotate: -120 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.05 }}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-success text-[#03140e] shadow-[0_0_30px_rgba(0,229,168,0.55)]"
        >
          <Check size={28} strokeWidth={3} aria-hidden="true" />
        </motion.div>
        <div>
          <h2 className="font-display text-[26px] font-bold leading-none text-success-fg">Accepted</h2>
          <p className="meta mt-1.5">
            All {result.totalCount} tests passed · Attempt #{submission?.attemptNumber || 1}
          </p>
        </div>
      </div>

      {comeback && (
        <motion.p
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.35 }}
          className="relative mt-4 flex items-start gap-2 rounded-xl border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-[14px] font-medium"
        >
          <Flame size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
          <span>
            Comeback! You cracked it after {pluralize(failedBefore, 'failed attempt')}. That is exactly what Retryout is about.
          </span>
        </motion.p>
      )}

      <div className="relative mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat icon={Zap} label="Runtime" value={formatRuntime(result.runtime)} accent="text-warning" />
        <Stat icon={Cpu} label="Memory" value={formatMemory(result.memory)} accent="text-cyan" />
        <Stat icon={Sparkles} label="XP earned" value={`+${rewards?.xpGained || 0}`} accent="text-primary-fg" />
        <Stat
          icon={ShieldCheck}
          label="Resilience"
          value={rewards?.resilienceGained ? `+${rewards.resilienceGained}` : rewards?.resilienceScore ?? 0}
          accent="text-success-fg"
        />
      </div>
      {rewards?.breakdown?.length > 0 && (
        <p className="meta relative mt-2.5">{rewards.breakdown.map((b) => `${b.label} +${b.xp}`).join(' · ')}</p>
      )}

      <div className="relative mt-5 flex flex-wrap gap-2.5">
        {nextProblem && (
          <Button onClick={onNext} size="md">
            Next problem <ArrowRight size={16} aria-hidden="true" />
          </Button>
        )}
        {failedBefore > 0 && (
          <Button variant="secondary" onClick={onShareStory}>
            <MessageSquareHeart size={16} aria-hidden="true" /> Share your Retry Story
          </Button>
        )}
        <Button variant="ghost" onClick={onViewSolution}>
          <BookOpenCheck size={16} aria-hidden="true" /> Compare with the solution
        </Button>
      </div>
    </motion.section>
  );
}

const FAIL_ICONS = { 'Time Limit Exceeded': Timer, 'Compilation Error': Code2, 'Runtime Error': AlertTriangle };

function FailedCard({ payload, onRetry, onWhyFail, isAuthed }) {
  const { result, submission, retry, rewards } = payload;
  const attempt = submission?.attemptNumber || 1;
  const tone = result.verdict === 'Time Limit Exceeded' || result.verdict === 'Compilation Error' ? 'warning' : 'danger';
  const Icon = FAIL_ICONS[result.verdict] || X;
  const errorText = result.compileOutput || result.errorMessage;
  const failed = result.failedIndex >= 0 ? result.tests[result.failedIndex] : null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, x: [0, -14, 12, -9, 7, -4, 2, 0] }}
      transition={{ opacity: { duration: 0.2 }, y: { duration: 0.2 }, x: { duration: 0.6, delay: 0.1, ease: 'easeInOut' } }}
      className={cn(
        'relative overflow-hidden rounded-2xl border p-5',
        tone === 'warning' ? 'border-warning/40' : 'border-danger/40',
      )}
      style={{
        background:
          tone === 'warning'
            ? 'radial-gradient(120% 140% at 0% 0%, rgba(255,176,32,0.13), transparent 60%)'
            : 'radial-gradient(120% 140% at 0% 0%, rgba(255,77,109,0.13), transparent 60%)',
      }}
      aria-live="polite"
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            'grid h-12 w-12 shrink-0 place-items-center rounded-full',
            tone === 'warning' ? 'bg-warning/15 text-warning-fg' : 'bg-danger/15 text-danger-fg',
          )}
        >
          <Icon size={26} strokeWidth={2.5} aria-hidden="true" />
        </div>
        <div>
          <h2 className={cn('font-display text-[26px] font-bold leading-none', tone === 'warning' ? 'text-warning-fg' : 'text-danger-fg')}>
            {result.verdict}
          </h2>
          <p className="meta mt-1.5">
            {result.passedCount} / {result.totalCount} tests passed
            {failed ? ` · failed on ${failed.isHidden ? `hidden test #${failed.index + 1}` : failed.label || `case ${failed.index + 1}`}` : ''}
            {' · '}Attempt #{attempt}
          </p>
        </div>
      </div>

      <p className="mt-4 font-display text-[19px] font-semibold leading-snug">{retryMessage(attempt)}</p>
      {verdictTip(result.verdict) && <p className="meta mt-1">{verdictTip(result.verdict)}</p>}

      {errorText && (
        <pre className="mt-3 max-h-48 overflow-auto rounded-xl border border-line bg-code px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap text-danger-fg">
          {errorText}
        </pre>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <RetryButton onClick={onRetry} />
        {isAuthed && (
          <Button variant="secondary" size="lg" onClick={onWhyFail} className="h-14 rounded-2xl">
            <Sparkles size={18} className="text-primary-fg" aria-hidden="true" /> Why did I fail?
          </Button>
        )}
      </div>

      <div className="mt-4 space-y-1.5">
        {retry && (
          <p className="flex items-center gap-2 text-[13.5px] text-muted">
            <CalendarClock size={15} className="shrink-0 text-primary-fg" aria-hidden="true" />
            <span>
              In your{' '}
              <Link to="/retry-queue" className="font-medium text-primary-fg hover:underline">
                Retry Queue
              </Link>{' '}
              · {dueLabel(retry.nextRetryDate).toLowerCase()}, or retry right now.
            </span>
          </p>
        )}
        {rewards?.xpGained > 0 && (
          <p className="flex items-center gap-2 text-[13.5px] text-muted">
            <Sparkles size={15} className="shrink-0 text-warning" aria-hidden="true" />
            +{rewards.xpGained} XP for showing up. Failed attempts still count as practice.
          </p>
        )}
      </div>
    </motion.section>
  );
}

function NotCountedCard({ payload, onSubmitAgain }) {
  return (
    <section className="rounded-2xl border border-line bg-surface-2/50 p-5" aria-live="polite">
      <h2 className="font-display text-xl font-bold">The judge had a hiccup</h2>
      <p className="meta mt-1.5">{payload.message || 'This attempt was not counted. Please submit again.'}</p>
      <Button className="mt-4" variant="secondary" onClick={onSubmitAgain}>
        Submit again
      </Button>
    </section>
  );
}

export function VerdictCard({ payload, ...handlers }) {
  if (!payload) return null;
  if (payload.counted === false) return <NotCountedCard payload={payload} onSubmitAgain={handlers.onSubmitAgain} />;
  if (payload.result.verdict === 'Accepted') return <AcceptedCard payload={payload} {...handlers} />;
  return <FailedCard payload={payload} {...handlers} />;
}
