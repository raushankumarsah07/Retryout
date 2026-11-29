import { useId } from 'react';
import { cn, formatDuration } from '../../lib/utils.js';

const TONES = {
  calm: { stroke: null, text: 'text-fg', glow: 'rgba(124,92,255,0.45)' },
  warn: { stroke: '#FFB020', text: 'text-warning-fg', glow: 'rgba(255,176,32,0.45)' },
  danger: { stroke: '#FF4D6D', text: 'text-danger-fg', glow: 'rgba(255,77,109,0.5)' },
};

/**
 * Countdown ring. `remaining` can go negative in soft mode (practice), where the ring turns
 * amber and shows how far over the target time the student is instead of forcing a submit.
 */
export function CountdownRing({ total, remaining, size = 64, stroke = 6, soft = false, paused = false, className, label }) {
  const gradientId = `cd-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const left = Math.max(0, remaining);
  const pct = total > 0 ? left / total : 0;
  const over = soft && remaining < 0;
  const tone = over ? 'warn' : pct <= 0.1 ? 'danger' : pct <= 0.25 ? 'warn' : 'calm';
  const t = TONES[tone];
  const urgent = !soft && tone === 'danger' && remaining > 0 && !paused;
  const big = size >= 80;

  return (
    <div
      className={cn('relative inline-grid shrink-0 place-items-center', urgent && 'motion-safe:animate-pulse', className)}
      style={{ width: size, height: size }}
      role="timer"
      aria-live="off"
      aria-label={label || (over ? `${formatDuration(-remaining)} over the target time` : `${formatDuration(left)} left`)}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C5CFF" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--ro-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={t.stroke || `url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={over ? 0 : circumference * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.4s', filter: `drop-shadow(0 0 5px ${t.glow})` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center leading-none">
        <div>
          <p className={cn('font-mono font-semibold tabular-nums', big ? 'text-xl' : 'text-[13px]', t.text)}>
            {over ? `+${formatDuration(-remaining)}` : formatDuration(left)}
          </p>
          {big && <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{over ? 'over' : 'left'}</p>}
        </div>
      </div>
    </div>
  );
}
