import { BookOpen, Calculator, Flame, Footprints, Lock, RotateCcw, Shield, Sparkles, Trophy, Zap, Bird } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export const BADGE_ICONS = {
  'first-solve': Sparkles,
  'streak-7': Flame,
  'fifty-problems': Trophy,
  'speed-demon': Zap,
  'comeback-kid': RotateCcw,
  'never-give-up': Shield,
  phoenix: Bird,
  storyteller: BookOpen,
  'quant-ace': Calculator,
};

export const TIER_STYLES = {
  bronze: { ring: 'from-[#d08a4e] to-[#8a4f24]', glow: 'rgba(208,138,78,0.45)', label: 'Bronze' },
  silver: { ring: 'from-[#e3e8f2] to-[#8b96ab]', glow: 'rgba(200,210,230,0.4)', label: 'Silver' },
  gold: { ring: 'from-[#ffd36b] to-[#e08a00]', glow: 'rgba(255,176,32,0.5)', label: 'Gold' },
  legendary: { ring: 'from-[#7C5CFF] via-[#22D3EE] to-[#00E5A8]', glow: 'rgba(124,92,255,0.6)', label: 'Legendary' },
};

/** Medallion-style badge. Locked badges render greyed-out. */
export function BadgeIcon({ badge, size = 56, locked = false, className }) {
  const Icon = locked ? Lock : BADGE_ICONS[badge?.id] || Footprints;
  const tier = TIER_STYLES[badge?.tier] || TIER_STYLES.bronze;
  return (
    <span
      className={cn('relative inline-grid shrink-0 place-items-center rounded-full p-[3px]', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        className={cn('absolute inset-0 rounded-full bg-gradient-to-br', locked ? 'from-[#3a4256] to-[#232a3b]' : tier.ring)}
        style={locked ? undefined : { boxShadow: `0 0 18px -2px ${tier.glow}` }}
      />
      <span className="relative grid h-full w-full place-items-center rounded-full bg-[#10162a]">
        <Icon size={Math.round(size * 0.42)} className={locked ? 'text-[#5b6478]' : 'text-white'} strokeWidth={2.2} />
      </span>
    </span>
  );
}
