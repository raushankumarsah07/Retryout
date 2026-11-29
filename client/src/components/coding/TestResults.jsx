import { motion } from 'framer-motion';
import { AlertTriangle, Check, EyeOff, Lock, Minus, TerminalSquare, Timer, X } from 'lucide-react';
import { cn } from '../../lib/utils.js';
import { formatRuntime } from '../../lib/verdicts.js';

export const TEST_STATUS = {
  pending: { label: 'Judging', icon: null, cls: 'border-line bg-surface-2/60 text-muted' },
  passed: { label: 'Passed', icon: Check, cls: 'border-success/35 bg-success/10 text-success-fg' },
  failed: { label: 'Wrong answer', icon: X, cls: 'border-danger/40 bg-danger/10 text-danger-fg' },
  error: { label: 'Runtime error', icon: AlertTriangle, cls: 'border-danger/40 bg-danger/10 text-danger-fg' },
  timeout: { label: 'Time limit', icon: Timer, cls: 'border-warning/40 bg-warning/10 text-warning-fg' },
  ran: { label: 'Ran', icon: TerminalSquare, cls: 'border-primary/35 bg-primary/10 text-primary-fg' },
  skipped: { label: 'Not run', icon: Minus, cls: 'border-line bg-surface-2/40 text-muted/80' },
};

const shortLabel = (test, index) => {
  if (test?.label === 'Custom input') return 'Custom';
  if (test?.isHidden) return `#${index + 1}`;
  return `Case ${index + 1}`;
};

/** Row of per-test chips. Pending chips shimmer until the result for that test is revealed. */
export function TestChips({ tests = [], pendingCount = 0, revealed = 0, selected, onSelect, judging = false }) {
  const count = judging ? pendingCount : tests.length;
  return (
    <div className="flex flex-wrap gap-2" role="list" aria-label="Test results">
      {Array.from({ length: count }, (_, i) => {
        const test = judging ? null : tests[i];
        const shown = !judging && i < revealed;
        const status = shown ? test.status : 'pending';
        const style = TEST_STATUS[status] || TEST_STATUS.skipped;
        const Icon = style.icon;
        const hidden = test?.isHidden;
        const selectable = shown && !hidden;
        const label = test ? shortLabel(test, i) : `Test ${i + 1}`;

        return (
          <motion.button
            key={`${i}-${status}`}
            type="button"
            role="listitem"
            disabled={!selectable}
            onClick={() => selectable && onSelect?.(i)}
            initial={shown ? { scale: 0.7, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 24 }}
            aria-pressed={selectable ? selected === i : undefined}
            aria-label={`${label}${hidden ? ' (hidden)' : ''}: ${style.label}`}
            className={cn(
              'relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-lg border px-2.5 text-[12.5px] font-semibold transition',
              style.cls,
              selectable && 'hover:brightness-125',
              selected === i && selectable && 'ring-2 ring-primary/70 ring-offset-1 ring-offset-bg',
              !selectable && 'cursor-default',
            )}
          >
            {status === 'pending' ? (
              <>
                <span className="skeleton absolute inset-0 rounded-none opacity-60" aria-hidden="true" />
                <span className="relative h-2 w-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
                <span className="relative">{label}</span>
              </>
            ) : (
              <>
                {Icon && <Icon size={14} strokeWidth={2.6} aria-hidden="true" />}
                {hidden && <Lock size={11} className="opacity-70" aria-hidden="true" />}
                <span>{label}</span>
                {test?.ms != null && status === 'passed' && !hidden && (
                  <span className="font-mono text-[11px] font-normal opacity-70">{formatRuntime(test.ms)}</span>
                )}
              </>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

function IOBlock({ title, children, tone }) {
  return (
    <div>
      <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">{title}</p>
      <pre
        className={cn(
          'max-h-44 overflow-auto rounded-xl border bg-code px-3.5 py-2.5 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-all',
          tone === 'good' && 'border-success/30',
          tone === 'bad' && 'border-danger/35',
          !tone && 'border-line',
        )}
      >
        {children}
      </pre>
    </div>
  );
}

/** Pair each input line with its parameter name: "nums = [1,2,3]". */
export function formatInput(input, signature) {
  const lines = String(input ?? '').split('\n');
  const params = signature?.params || [];
  if (params.length && lines.length === params.length) {
    return lines.map((line, i) => `${params[i].name} = ${line}`).join('\n');
  }
  return String(input ?? '');
}

/** Input / expected / output / stdout for one visible test, or a note for a hidden one. */
export function TestDetail({ test, signature }) {
  if (!test) return null;
  if (test.isHidden) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-line bg-surface-2/50 p-4 text-[14px]">
        <EyeOff size={18} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
        <div>
          <p className="font-semibold">{test.label || 'Hidden test'} is hidden</p>
          <p className="meta mt-1">
            Hidden tests keep things fair. Think about edge cases: the smallest input, all-equal values, negatives, duplicates and the largest
            input allowed by the constraints.
          </p>
        </div>
      </div>
    );
  }
  const failed = test.status === 'failed';
  return (
    <div className="space-y-3">
      <IOBlock title="Input">{formatInput(test.input, signature)}</IOBlock>
      {test.output != null && (
        <IOBlock title="Your output" tone={test.status === 'passed' ? 'good' : failed ? 'bad' : undefined}>
          {test.output}
        </IOBlock>
      )}
      {test.expected != null && (
        <IOBlock title="Expected" tone={failed ? 'good' : undefined}>
          {test.expected}
        </IOBlock>
      )}
      {test.stdout ? <IOBlock title="Stdout (your prints)">{test.stdout}</IOBlock> : null}
      {test.status === 'skipped' && <p className="meta">This test did not run because the program stopped earlier.</p>}
    </div>
  );
}
