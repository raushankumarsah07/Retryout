import { motion, useInView } from 'framer-motion';
import { useId, useRef } from 'react';

/** Animated circular progress ring with a gradient stroke. */
export function ProgressRing({
  value = 0,
  max = 100,
  size = 120,
  stroke = 10,
  colors = ['#7C5CFF', '#22D3EE'],
  label,
  children,
  className,
  delay = 0,
}) {
  const rawId = useId();
  const id = `ring-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;

  return (
    <div
      className={`relative inline-grid shrink-0 place-items-center ${className || ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label || `${Math.round(pct * 100)}%`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors[0]} />
            <stop offset="100%" stopColor={colors[1] || colors[0]} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--ro-line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - pct) }}
          transition={{ duration: 1.4, delay, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${colors[0]}66)` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Thin horizontal progress bar with gradient fill; fills up when scrolled into view. */
export function ProgressBar({ value = 0, max = 100, className, barClassName, label, height = 8 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -40px 0px' });
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      ref={ref}
      className={`w-full overflow-hidden rounded-full bg-surface-2 ${className || ''}`}
      style={{ height }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
    >
      <motion.div
        className={`h-full rounded-full bg-gradient-brand ${barClassName || ''}`}
        style={{ width: 0 }}
        animate={{ width: inView ? `${pct}%` : 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}
