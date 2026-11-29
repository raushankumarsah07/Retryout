import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheck, RotateCcw } from 'lucide-react';
import { cn, pluralize } from '../../lib/utils.js';

/**
 * "Attempt #N" pill. The number flips up whenever a new attempt is counted.
 * Once solved it celebrates the attempt that cracked it instead.
 */
export function AttemptCounter({ attempt = 1, failed = 0, solved = false, solvedOn = null, className }) {
  const cracked = solved && solvedOn;
  const title = solved
    ? `Solved${solvedOn ? ` on attempt #${solvedOn}` : ''}. You have submitted ${pluralize(attempt - 1, 'time')} so far.`
    : failed
      ? `${pluralize(failed, 'failed attempt')} so far. Each one grows your Resilience Score when you finally crack it.`
      : 'Your first attempt at this problem.';
  const number = cracked ? solvedOn : attempt;
  const Icon = cracked ? CircleCheck : RotateCcw;

  return (
    <div
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold',
        solved ? 'border-success/35 bg-success/10 text-success-fg' : 'border-primary/35 bg-primary/10 text-primary-fg',
        className,
      )}
      title={title}
      aria-live="polite"
      aria-label={cracked ? `Solved on attempt number ${solvedOn}` : `Attempt number ${attempt}`}
    >
      <Icon size={14} aria-hidden="true" />
      <span aria-hidden="true">{cracked ? 'Cracked on' : 'Attempt'}</span>
      <span className="relative inline-flex h-5 items-center overflow-hidden font-mono tabular-nums" aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={`${cracked ? 's' : 'a'}${number}`}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          >
            #{number}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
}
