import { useEffect, useMemo, useState } from 'react';
import { cn, prefersReducedMotion } from '../../lib/utils.js';

const FAIL = 'Failed?';
const RETRY = 'Retry.';
const REST = 'Crack your placements. One retry at a time.';

function buildFrames() {
  const frames = [];
  for (let i = 1; i <= FAIL.length; i += 1) frames.push({ first: FAIL.slice(0, i), variant: 'fail', second: '', delay: 95 });
  frames.push({ ...frames[frames.length - 1], delay: 950 });
  for (let i = FAIL.length - 1; i >= 0; i -= 1) frames.push({ first: FAIL.slice(0, i), variant: 'fail', second: '', delay: 45 });
  for (let i = 1; i <= RETRY.length; i += 1) frames.push({ first: RETRY.slice(0, i), variant: 'retry', second: '', delay: 115 });
  frames.push({ ...frames[frames.length - 1], delay: 380 });
  for (let i = 1; i <= REST.length; i += 1) frames.push({ first: RETRY, variant: 'retry', second: REST.slice(0, i), delay: 30 });
  return frames;
}

function Caret() {
  return <span className="ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.08em] animate-blink rounded-sm bg-cyan" />;
}

/**
 * Hero headline: types "Failed? ", replaces it with "Retry." and finishes
 * with "Crack your placements. One retry at a time."
 */
export function TypingHeadline({ className }) {
  const frames = useMemo(buildFrames, []);
  const [index, setIndex] = useState(() => (prefersReducedMotion() ? frames.length - 1 : 0));

  useEffect(() => {
    if (index >= frames.length - 1) return undefined;
    const t = setTimeout(() => setIndex((i) => i + 1), frames[index].delay);
    return () => clearTimeout(t);
  }, [index, frames]);

  const frame = frames[index];

  return (
    <h1
      className={cn('font-display text-[36px] font-bold leading-[1.1] tracking-tight sm:text-[48px] lg:text-[56px]', className)}
      aria-label={`${RETRY} ${REST}`}
    >
      <span aria-hidden="true" className="grid">
        <span className="invisible col-start-1 row-start-1">
          <span className="block">{FAIL}</span>
          <span className="block">{REST}</span>
        </span>
        <span className="col-start-1 row-start-1">
          <span className="block min-h-[1.1em]">
            <span className={frame.variant === 'fail' ? 'text-danger' : 'text-gradient'}>{frame.first}</span>
            {!frame.second && <Caret />}
          </span>
          <span className="block text-fg">
            {frame.second}
            {frame.second && <Caret />}
          </span>
        </span>
      </span>
    </h1>
  );
}
