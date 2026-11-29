import { animate, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { cn, formatNumber, prefersReducedMotion } from '../../lib/utils.js';

/** Counts up to `value` when scrolled into view. */
export function AnimatedCounter({ value = 0, duration = 1.3, format = formatNumber, className, decimals = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const fromRef = useRef(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    const target = Number(value) || 0;
    if (prefersReducedMotion()) {
      setDisplay(target);
      fromRef.current = target;
      return undefined;
    }
    const controls = animate(fromRef.current, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(v),
      onComplete: () => {
        fromRef.current = target;
      },
    });
    return () => controls.stop();
  }, [inView, value, duration]);

  const shown = decimals ? Number(display.toFixed(decimals)) : Math.round(display);
  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {format(shown)}
    </span>
  );
}
