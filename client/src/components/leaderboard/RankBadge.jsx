import { cn } from '../../lib/utils.js';

export const MEDALS = {
  1: { label: 'Gold', ring: '#FFB020', fill: 'linear-gradient(135deg, #FFD36E, #FFB020)', text: '#3B2600', glow: 'rgba(255,176,32,0.55)' },
  2: { label: 'Silver', ring: '#C3CBD8', fill: 'linear-gradient(135deg, #EEF2F7, #AEB8C7)', text: '#1F2733', glow: 'rgba(195,203,216,0.45)' },
  3: { label: 'Bronze', ring: '#D08A4E', fill: 'linear-gradient(135deg, #F0B27A, #C2773D)', text: '#3A1D06', glow: 'rgba(208,138,78,0.45)' },
};

/** Rank number; the top three get a gold / silver / bronze medal. */
export function RankBadge({ rank, size = 28, className }) {
  const medal = MEDALS[rank];
  if (!medal) {
    return (
      <span
        className={cn('grid shrink-0 place-items-center font-mono text-[13px] font-semibold text-muted', className)}
        style={{ width: size, height: size }}
        aria-label={`Rank ${rank}`}
      >
        {rank}
      </span>
    );
  }
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-full font-mono font-bold', className)}
      style={{
        width: size,
        height: size,
        background: medal.fill,
        color: medal.text,
        fontSize: Math.round(size * 0.46),
        boxShadow: `0 0 12px ${medal.glow}`,
      }}
      aria-label={`Rank ${rank} (${medal.label})`}
    >
      {rank}
    </span>
  );
}
