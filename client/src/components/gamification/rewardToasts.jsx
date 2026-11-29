import { motion } from 'framer-motion';
import { Flame, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { celebrate } from '../../lib/confetti.js';
import { BadgeIcon, TIER_STYLES } from './BadgeIcon.jsx';

function ToastShell({ t, children, accent = 'rgba(124,92,255,0.5)' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.95 }}
      animate={t.visible ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -12, scale: 0.95 }}
      transition={{ type: 'spring', bounce: 0.3, duration: 0.45 }}
      className="card pointer-events-auto flex max-w-sm items-center gap-3 px-4 py-3"
      style={{ boxShadow: `0 0 0 1px ${accent}, 0 16px 40px -16px ${accent}` }}
      role="status"
      onClick={() => toast.dismiss(t.id)}
    >
      {children}
    </motion.div>
  );
}

function XpToast({ t, xp, resilience, comeback }) {
  return (
    <ToastShell t={t}>
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-brand text-white">
        <Sparkles size={20} aria-hidden="true" />
      </span>
      <div className="leading-tight">
        <p className="font-display text-lg font-bold">
          +{xp} XP{comeback ? <span className="ml-1.5 text-sm font-semibold text-success-fg">comeback bonus!</span> : null}
        </p>
        {resilience > 0 && (
          <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted">
            <ShieldCheck size={14} className="text-success-fg" aria-hidden="true" /> Resilience +{resilience}
          </p>
        )}
      </div>
    </ToastShell>
  );
}

function BadgeToast({ t, badge }) {
  const tier = TIER_STYLES[badge.tier] || TIER_STYLES.bronze;
  return (
    <ToastShell t={t} accent={tier.glow}>
      <motion.span initial={{ rotate: -30, scale: 0.4 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0.55 }}>
        <BadgeIcon badge={badge} size={50} />
      </motion.span>
      <div className="leading-tight">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-warning-fg">Badge unlocked</p>
        <p className="font-display text-base font-bold">{badge.name}</p>
        <p className="mt-0.5 text-[13px] text-muted">{badge.description}</p>
      </div>
    </ToastShell>
  );
}

function LevelToast({ t, level }) {
  return (
    <ToastShell t={t} accent="rgba(34,211,238,0.5)">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/15 text-cyan">
        <TrendingUp size={20} aria-hidden="true" />
      </span>
      <div className="leading-tight">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan">Level up</p>
        <p className="font-display text-base font-bold">
          Level {level.level} · {level.title}
        </p>
      </div>
    </ToastShell>
  );
}

function StreakToast({ t, streak }) {
  return (
    <ToastShell t={t} accent="rgba(255,176,32,0.5)">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-warning/15 text-warning">
        <Flame size={20} className="animate-flicker" aria-hidden="true" />
      </span>
      <p className="font-display text-base font-bold">{streak}-day streak! Keep the flame alive.</p>
    </ToastShell>
  );
}

/**
 * rewards: { xpGained, resilienceGained, comeback, newBadges: [], levelUp, streakIncreased, streak }
 */
export function showRewards(rewards, { silentXp = false } = {}) {
  if (!rewards) return;
  const { xpGained = 0, resilienceGained = 0, comeback = false, newBadges = [], levelUp = null, streakIncreased, streak } = rewards;
  if (xpGained > 0 && !silentXp) {
    toast.custom((t) => <XpToast t={t} xp={xpGained} resilience={resilienceGained} comeback={comeback} />, { duration: 2800 });
  }
  if (streakIncreased && streak > 1) {
    setTimeout(() => toast.custom((t) => <StreakToast t={t} streak={streak} />, { duration: 3000 }), 350);
  }
  if (levelUp) {
    setTimeout(() => {
      celebrate({ intensity: 0.6 });
      toast.custom((t) => <LevelToast t={t} level={levelUp} />, { duration: 4500 });
    }, 500);
  }
  newBadges.forEach((badge, i) => {
    setTimeout(() => {
      celebrate({ intensity: 0.8 });
      toast.custom((t) => <BadgeToast t={t} badge={badge} />, { duration: 6000 });
    }, 900 + i * 1100);
  });
}
