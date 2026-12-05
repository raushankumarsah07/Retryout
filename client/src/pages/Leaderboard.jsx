import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpenCheck,
  Brain,
  CalendarCheck,
  CalendarDays,
  Code2,
  Crown,
  Flame,
  Globe,
  GraduationCap,
  LogIn,
  Medal,
  MessageSquareHeart,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Timer,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { MEDALS, RankBadge } from '../components/leaderboard/RankBadge.jsx';
import { AnimatedCounter } from '../components/ui/AnimatedCounter.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/Chip.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { cn, formatDate, formatNumber, pluralize } from '../lib/utils.js';

const PERIOD_TABS = [
  { id: 'weekly', label: 'This week', icon: CalendarDays },
  { id: 'all', label: 'All-time', icon: Trophy },
];

const SCOPE_OPTIONS = [
  { value: 'global', label: 'Global', icon: Globe },
  { value: 'college', label: 'My college', icon: GraduationCap },
];

const PODIUM = [
  { place: 2, height: 'h-20 sm:h-28', avatar: 56, delay: 0.15 },
  { place: 1, height: 'h-28 sm:h-40', avatar: 72, delay: 0 },
  { place: 3, height: 'h-14 sm:h-20', avatar: 52, delay: 0.3 },
];

/** "2026-11-24" in the viewer's own timezone (a bare ISO date would be read as UTC). */
const sinceLabel = (since) => (since ? formatDate(`${since}T00:00:00`, { day: 'numeric', month: 'short' }) : '');

function useBoardParams() {
  const [params, setParams] = useSearchParams();
  const period = params.get('period') === 'all' ? 'all' : 'weekly';
  const scope = params.get('scope') === 'college' ? 'college' : 'global';
  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      const isDefault = (key === 'period' && value === 'weekly') || (key === 'scope' && value === 'global');
      if (isDefault) next.delete(key);
      else next.set(key, value);
    });
    setParams(next, { replace: true });
  };
  return { period, scope, update };
}

/** What it takes to climb one spot, measured against the visible board. */
function nextTarget(me, entries) {
  if (!me) return null;
  if (me.rank === 1) return { text: 'You are #1. Keep retrying to defend the crown.' };
  const above = [...entries].reverse().find((e) => me.rank == null || e.rank < me.rank);
  if (!above) return { text: 'Earn any XP to claim the #1 spot.' };
  const gap = Math.max(1, above.xp - me.xp + 1);
  const offBoard = me.rank == null || me.rank > entries[entries.length - 1].rank;
  if (offBoard && entries.length >= 3) return { gap, text: `to break into the top ${entries.length}` };
  return { gap, text: `to pass ${above.user.name.split(' ')[0]} for #${above.rank}`, };
}

function XpValue({ entry, period, size = 'md' }) {
  const sub =
    period === 'weekly'
      ? `${formatNumber(entry.totalXp)} total`
      : entry.weeklyXp > 0
        ? `+${formatNumber(entry.weeklyXp)} this week`
        : null;
  return (
    <div className="text-right leading-tight">
      <p className={cn('font-mono font-bold', size === 'lg' ? 'text-lg' : 'text-[15px]')}>
        {formatNumber(entry.xp)}
        <span className="ml-1 text-[11px] font-medium text-muted">XP</span>
      </p>
      {sub && <p className={cn('mt-0.5 text-[11px]', period === 'all' ? 'font-medium text-success-fg' : 'text-muted')}>{sub}</p>}
    </div>
  );
}

function Header({ period, scope, update, since }) {
  return (
    <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">Leaderboard</p>
        <h1 className="mt-2 font-display text-[32px] font-bold leading-tight sm:text-[40px]">
          Persistence, <span className="text-gradient">ranked.</span>
        </h1>
        <p className="mt-2 text-muted">
          XP rewards every solve, and a comeback after a fail earns a bonus on top.{' '}
          {period === 'weekly'
            ? `This board counts XP from the last 7 days${since ? ` (since ${sinceLabel(since)})` : ''}, so everyone gets a fresh shot each week.`
            : 'This board counts all XP since day one.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Tabs tabs={PERIOD_TABS} value={period} onChange={(value) => update({ period: value })} ariaLabel="Leaderboard period" />
        <Segmented options={SCOPE_OPTIONS} value={scope} onChange={(value) => update({ scope: value })} ariaLabel="Leaderboard scope" />
      </div>
    </header>
  );
}

function SpotlightCard({ icon: Icon, tone, eyebrow, entry, value, detail, emptyText, loading }) {
  return (
    <div className="card card-hover relative overflow-hidden p-4">
      <div className={cn('pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl', tone.glow)} aria-hidden="true" />
      <p className={cn('relative flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]', tone.text)}>
        <Icon size={13} aria-hidden="true" /> {eyebrow}
      </p>
      {loading ? (
        <div className="relative mt-3 flex items-center gap-3" aria-hidden="true">
          <div className="skeleton h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-2/3" />
            <div className="skeleton h-3 w-1/2" />
          </div>
        </div>
      ) : entry ? (
        <div className="relative mt-3 flex items-center gap-3">
          <Avatar user={entry.user} size={40} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-semibold">{entry.user.name}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{detail}</p>
          </div>
          <p className={cn('shrink-0 font-display text-xl font-bold', tone.text)}>{value}</p>
        </div>
      ) : (
        <p className="relative mt-3 text-[13px] leading-snug text-muted">{emptyText}</p>
      )}
    </div>
  );
}

function Spotlights({ spotlight, loading }) {
  const comeback = spotlight?.comeback;
  const streak = spotlight?.streak;
  const resilience = spotlight?.resilience;
  return (
    <section aria-label="This week's spotlight" className="grid gap-4 sm:grid-cols-3">
      <SpotlightCard
        icon={RotateCcw}
        tone={{ text: 'text-warning-fg', glow: 'bg-warning/25' }}
        eyebrow="Comeback of the week"
        loading={loading}
        entry={comeback}
        value={`×${comeback?.comebacks ?? 0}`}
        detail={comeback && `${pluralize(comeback.comebacks, 'solve')} after ${pluralize(comeback.failedAttempts, 'failed attempt')}`}
        emptyText="Up for grabs. Solve a problem you failed before and this spot is yours."
      />
      <SpotlightCard
        icon={Flame}
        tone={{ text: 'text-[#FF8A3D]', glow: 'bg-[#FF8A3D]/25' }}
        eyebrow="Longest live streak"
        loading={loading}
        entry={streak}
        value={streak ? `${streak.streak}d` : ''}
        detail={streak && `${pluralize(streak.streak, 'day')} in a row and counting`}
        emptyText="No live streaks right now. Practice today to start one."
      />
      <SpotlightCard
        icon={ShieldCheck}
        tone={{ text: 'text-success-fg', glow: 'bg-success/20' }}
        eyebrow="Most resilient"
        loading={loading}
        entry={resilience}
        value={resilience ? formatNumber(resilience.resilienceScore) : ''}
        detail="Highest Resilience Score on Retryout"
        emptyText="Resilience grows when you solve something after failing it. Be the first."
      />
    </section>
  );
}

function PodiumSpot({ entry, slot, period }) {
  if (!entry) {
    return (
      <div className="flex min-w-0 flex-1 flex-col items-center justify-end">
        <div className="mb-3 grid h-12 w-12 place-items-center rounded-full border border-dashed border-line-strong text-muted">
          <span className="font-mono text-sm">{slot.place}</span>
        </div>
        <p className="text-xs text-muted">Open spot</p>
        <div className={cn('mt-3 w-full rounded-t-2xl border border-b-0 border-dashed border-line bg-surface-2/30', slot.height)} />
      </div>
    );
  }
  const medal = MEDALS[entry.rank] || null;
  const first = slot.place === 1 && entry.rank === 1;
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-end">
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 + slot.delay, type: 'spring', stiffness: 260, damping: 20 }}
        className="flex w-full min-w-0 flex-col items-center text-center"
      >
        <div className="relative">
          {first && (
            <motion.span
              className="absolute -top-7 left-1/2 -translate-x-1/2 text-warning drop-shadow-[0_0_10px_rgba(255,176,32,0.7)]"
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              aria-hidden="true"
            >
              <Crown size={26} fill="currentColor" />
            </motion.span>
          )}
          <span
            className="block rounded-full p-[3px]"
            style={{ background: medal ? medal.fill : 'var(--ro-line-strong)', boxShadow: medal ? `0 0 24px ${medal.glow}` : undefined }}
          >
            <Avatar user={entry.user} size={slot.avatar} className="border-2 border-[var(--ro-surface)]" />
          </span>
          <RankBadge rank={entry.rank} size={24} className="absolute -bottom-1 -right-1 border-2 border-[var(--ro-surface)]" />
        </div>
        <p className="mt-3 w-full truncate px-1 text-sm font-semibold sm:text-base">
          {entry.user.name}
          {entry.isMe && <span className="ml-1 text-xs font-medium text-primary-fg">(you)</span>}
        </p>
        <p className="hidden w-full truncate px-1 text-xs text-muted sm:block">{entry.user.college || entry.user.levelTitle}</p>
        <p className="mt-1 font-mono text-[15px] font-bold sm:text-lg">
          <AnimatedCounter value={entry.xp} />
          <span className="ml-1 text-[11px] font-medium text-muted">XP</span>
        </p>
        {period === 'all' && entry.weeklyXp > 0 && <p className="text-[11px] font-medium text-success-fg">+{formatNumber(entry.weeklyXp)} this week</p>}
      </motion.div>
      <motion.div
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ delay: slot.delay, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        style={{ originY: 1 }}
        className={cn('relative mt-3 w-full overflow-hidden rounded-t-2xl border border-b-0', slot.height, entry.isMe ? 'border-primary/60' : 'border-line')}
      >
        <div className="absolute inset-0 opacity-25" style={{ background: medal ? medal.fill : 'var(--ro-surface-2)' }} aria-hidden="true" />
        <div className="absolute inset-x-0 top-0 h-px" style={{ background: medal?.ring || 'var(--ro-line-strong)' }} aria-hidden="true" />
        <span className="relative grid h-full place-items-center font-display text-3xl font-bold opacity-80 sm:text-5xl" style={{ color: medal?.ring }}>
          {entry.rank}
        </span>
      </motion.div>
    </div>
  );
}

function Podium({ entries, period }) {
  return (
    <section aria-label="Top three" className="card overflow-hidden px-3 pb-0 pt-10 sm:px-8">
      <div className="mx-auto flex max-w-xl items-end gap-2 sm:gap-4">
        {PODIUM.map((slot) => (
          <PodiumSpot key={slot.place} slot={slot} entry={entries[slot.place - 1]} period={period} />
        ))}
      </div>
    </section>
  );
}

function StatCell({ icon: Icon, value, className, label }) {
  return (
    <span className={cn('hidden items-center justify-end gap-1.5 font-mono text-[13px] md:flex', className)} title={label}>
      <Icon size={14} aria-hidden="true" />
      <span className="sr-only">{label}: </span>
      {formatNumber(value)}
    </span>
  );
}

const ROW_GRID = 'grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[48px_minmax(0,1fr)_72px_88px_72px_112px]';

function BoardRow({ entry, period, index = 0 }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 12) * 0.03 }}
      className={cn(
        ROW_GRID,
        'rounded-xl px-3 py-2.5 transition-colors',
        entry.isMe ? 'bg-primary/10 ring-1 ring-inset ring-primary/40' : 'hover:bg-surface-2/60',
      )}
      aria-current={entry.isMe ? 'true' : undefined}
    >
      {entry.rank ? <RankBadge rank={entry.rank} size={28} /> : <span className="text-center font-mono text-[13px] text-muted">–</span>}
      <div className="flex min-w-0 items-center gap-3">
        <Avatar user={entry.user} size={36} ring={entry.isMe} />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[15px] font-semibold">
            {entry.user.name}
            {entry.isMe && <span className="ml-1.5 text-xs font-medium text-primary-fg">(you)</span>}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">
            <span className="font-medium text-fg/80">Lv {entry.user.level}</span> {entry.user.levelTitle}
            {entry.user.college && <span className="hidden sm:inline"> · {entry.user.college}</span>}
          </p>
          <p className="mt-1 flex items-center gap-3 text-[11px] text-muted md:hidden">
            <span className="inline-flex items-center gap-1">
              <Flame size={12} className="text-warning" aria-hidden="true" />
              {entry.streak}
              <span className="sr-only"> day streak</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={12} className="text-success-fg" aria-hidden="true" />
              {entry.resilienceScore}
              <span className="sr-only"> resilience</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <BookOpenCheck size={12} aria-hidden="true" />
              {entry.solved} solved
            </span>
          </p>
        </div>
      </div>
      <StatCell icon={Flame} value={entry.streak} label="Day streak" className="[&>svg]:text-warning" />
      <StatCell icon={ShieldCheck} value={entry.resilienceScore} label="Resilience Score" className="[&>svg]:text-success-fg" />
      <StatCell icon={BookOpenCheck} value={entry.solved} label="Solved" className="[&>svg]:text-muted" />
      <XpValue entry={entry} period={period} />
    </motion.li>
  );
}

function RankedList({ entries, me, period, total }) {
  const rest = entries.slice(3);
  const meVisible = entries.some((e) => e.isMe);
  const pinMe = me && !meVisible;
  if (!rest.length && !pinMe) return null;
  return (
    <section className="card p-2 sm:p-3" aria-label="Rankings">
      <div className={cn(ROW_GRID, 'hidden px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted md:grid')} aria-hidden="true">
        <span>Rank</span>
        <span>Student</span>
        <span className="text-right">Streak</span>
        <span className="text-right">Resilience</span>
        <span className="text-right">Solved</span>
        <span className="text-right">{period === 'weekly' ? 'XP this week' : 'Total XP'}</span>
      </div>
      {rest.length > 0 && (
        <ol className="space-y-0.5">
          {rest.map((entry, i) => (
            <BoardRow key={entry.user.id} entry={entry} period={period} index={i} />
          ))}
        </ol>
      )}
      {pinMe && (
        <>
          <div className="my-2 flex items-center gap-3 px-3 text-[11px] text-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            {total > entries.length ? `${formatNumber(total - entries.length)} more on the board` : 'Your spot'}
            <span className="h-px flex-1 bg-line" />
          </div>
          <ol>
            <BoardRow entry={me} period={period} />
          </ol>
        </>
      )}
    </section>
  );
}

function BoardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading leaderboard">
      <div className="card px-3 pt-10 sm:px-8">
        <div className="mx-auto flex max-w-xl items-end gap-2 sm:gap-4">
          {PODIUM.map((slot) => (
            <div key={slot.place} className="flex flex-1 flex-col items-center">
              <div className="skeleton rounded-full" style={{ width: slot.avatar, height: slot.avatar }} />
              <div className="skeleton mt-3 h-3.5 w-20" />
              <div className="skeleton mt-2 h-4 w-14" />
              <div className={cn('skeleton mt-3 w-full rounded-b-none rounded-t-2xl', slot.height)} />
            </div>
          ))}
        </div>
      </div>
      <div className="card space-y-1 p-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-2.5">
            <div className="skeleton h-7 w-7 rounded-full" />
            <div className="skeleton h-9 w-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-3.5 w-40 max-w-full" />
              <div className="skeleton h-3 w-24" />
            </div>
            <div className="skeleton h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

function YourStanding({ me, entries, period }) {
  if (!me) return null;
  const target = nextTarget(me, entries);
  return (
    <section className="card border-gradient relative overflow-hidden p-5" aria-labelledby="standing-heading">
      <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary/25 blur-3xl" aria-hidden="true" />
      <p id="standing-heading" className="relative text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-fg">
        Your standing
      </p>
      <div className="relative mt-3 flex items-center gap-3">
        <Avatar user={me.user} size={48} ring />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-semibold">{me.user.name}</p>
          <p className="mt-0.5 text-xs text-muted">
            Lv {me.user.level} · {me.user.levelTitle}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-[32px] font-bold leading-none">{me.rank ? `#${me.rank}` : '–'}</p>
          <p className="mt-1 text-[11px] text-muted">{me.rank ? 'rank' : 'not ranked'}</p>
        </div>
      </div>
      <dl className="relative mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          { label: period === 'weekly' ? 'XP this week' : 'Total XP', value: me.xp },
          { label: 'Streak', value: me.streak },
          { label: 'Resilience', value: me.resilienceScore },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-line bg-surface-2/50 px-2 py-2.5">
            <dt className="text-[11px] text-muted">{stat.label}</dt>
            <dd className="mt-0.5 font-mono text-base font-bold">
              <AnimatedCounter value={stat.value} />
            </dd>
          </div>
        ))}
      </dl>
      {target && (
        <p className="relative mt-4 flex items-start gap-2 rounded-xl bg-primary/10 px-3 py-2.5 text-[13px] leading-snug">
          <TrendingUp size={16} className="mt-0.5 shrink-0 text-primary-fg" aria-hidden="true" />
          <span>
            {target.gap ? (
              <>
                <span className="font-mono font-bold text-primary-fg">{formatNumber(target.gap)} XP</span> {target.text}.
              </>
            ) : (
              target.text
            )}
            {me.rank == null && period === 'weekly' && ' Any solve or retry this week puts you on the board.'}
          </span>
        </p>
      )}
      <Button className="relative mt-4 w-full" to="/practice">
        Earn XP now <ArrowRight size={15} aria-hidden="true" />
      </Button>
    </section>
  );
}

function GuestCard() {
  return (
    <section className="card relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary/25 blur-3xl" aria-hidden="true" />
      <Medal size={28} className="relative text-warning" aria-hidden="true" />
      <p className="relative mt-3 font-display text-lg font-bold">Where would you rank?</p>
      <p className="relative mt-1 text-[13px] text-muted">
        Create a free account and your first solve puts you on this week&apos;s board. Failed attempts earn XP too.
      </p>
      <div className="relative mt-4 flex flex-wrap gap-2">
        <Button size="sm" to="/signup">
          Join Retryout
        </Button>
        <Button size="sm" variant="secondary" to="/login?next=/leaderboard">
          <LogIn size={14} aria-hidden="true" /> Log in
        </Button>
      </div>
    </section>
  );
}

function HowXpWorks() {
  const { xpRules: rules, badges } = useMeta();
  if (!rules) return null;
  const badgeXp = badges.length ? Math.min(...badges.map((b) => b.xp || 0)) : 0;
  const items = [
    { icon: Code2, label: 'Solve a coding problem', value: `+${rules.solve.Easy} / ${rules.solve.Medium} / ${rules.solve.Hard}`, hint: 'Easy / Medium / Hard' },
    {
      icon: RotateCcw,
      label: 'Comeback bonus',
      value: `+${rules.comebackPerFail} per fail`,
      hint: `When you solve after failing (up to +${rules.comebackCap})`,
      highlight: true,
    },
    { icon: RefreshCw, label: 'Effort XP', value: `+${rules.effortPerFail} per fail`, hint: `Failed attempts still count (up to ${rules.effortCapPerProblem} per problem)` },
    {
      icon: Brain,
      label: 'Aptitude answer',
      value: `+${rules.aptitudeCorrect.Easy} / ${rules.aptitudeCorrect.Medium} / ${rules.aptitudeCorrect.Hard}`,
      hint: `Plus +${rules.aptitudeComeback} per miss when you get a retried question right`,
    },
    { icon: CalendarCheck, label: 'Daily Challenge', value: `+${rules.dailyChallenge}`, hint: 'Bonus on top of the solve' },
    { icon: Timer, label: 'Finish a timed test', value: `+${rules.testCompleted}`, hint: 'Answer at least half the questions' },
    { icon: MessageSquareHeart, label: 'Verified Retry Story', value: `+${rules.story}`, hint: 'Your first story about a real comeback' },
    ...(badgeXp ? [{ icon: Zap, label: 'Unlock a badge', value: `+${badgeXp} or more`, hint: 'Rarer badges are worth more' }] : []),
  ];
  return (
    <section className="card p-5" aria-labelledby="xp-heading">
      <h2 id="xp-heading" className="flex items-center gap-2 font-display text-base font-bold">
        <Zap size={17} className="text-warning" aria-hidden="true" /> How XP works
      </h2>
      <ul className="mt-3 space-y-1">
        {items.map((item) => (
          <li key={item.label} className={cn('flex items-start gap-3 rounded-xl px-2 py-2', item.highlight && 'bg-warning/10')}>
            <span className={cn('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg', item.highlight ? 'bg-warning/20 text-warning-fg' : 'bg-surface-2 text-muted')}>
              <item.icon size={14} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-semibold">{item.label}</p>
                <p className={cn('shrink-0 font-mono text-xs font-bold', item.highlight ? 'text-warning-fg' : 'text-success-fg')}>{item.value}</p>
              </div>
              <p className="mt-0.5 text-[11px] text-muted">{item.hint}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-line pt-3 text-xs italic text-muted">Failing still earns XP. Quitting is the only thing that doesn&apos;t.</p>
    </section>
  );
}

function BoardEmpty({ data, period, scope, isAuthed }) {
  if (data.needsCollege) {
    return isAuthed ? (
      <EmptyState
        className="card"
        icon={GraduationCap}
        title="Add your college to see this board"
        description="Tell us where you study and you can compare progress with your classmates."
        action={<Button to="/profile?edit=1">Add my college</Button>}
      />
    ) : (
      <EmptyState
        className="card"
        icon={GraduationCap}
        title="Log in to see your college board"
        description="The college board ranks you against students from your own campus."
        action={
          <Button to="/login?next=%2Fleaderboard%3Fscope%3Dcollege">
            <LogIn size={15} aria-hidden="true" /> Log in
          </Button>
        }
      />
    );
  }
  const where = scope === 'college' && data.college ? ` at ${data.college}` : '';
  return (
    <EmptyState
      className="card"
      icon={Trophy}
      title={period === 'weekly' ? 'The week is wide open' : 'No XP on the board yet'}
      description={
        period === 'weekly'
          ? `Nobody${where} has earned XP in the last 7 days. Solve one problem and you are #1.`
          : `Nobody${where} has earned XP yet. Your first solve makes history.`
      }
      action={
        <Button to="/practice">
          Start practicing <ArrowRight size={15} aria-hidden="true" />
        </Button>
      }
    />
  );
}

export default function Leaderboard() {
  usePageTitle('Leaderboard');
  const { user, status, isAuthed } = useAuth();
  const { period, scope, update } = useBoardParams();
  const { data, error, loading, reload } = useApi(status === 'loading' ? null : '/leaderboard', {
    params: { period, scope, limit: 50 },
    deps: [user?.id || null],
  });

  const current = data && data.period === period && data.scope === scope ? data : null;
  const entries = current?.entries || [];
  const showSkeleton = !current && (loading || status === 'loading');

  return (
    <div className="mx-auto w-full max-w-none px-4 py-8 sm:px-6 lg:py-10">
      <Header period={period} scope={scope} update={update} since={data?.since} />

      <div className="mt-8">
        <Spotlights spotlight={data?.spotlight} loading={!data && !error} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          {showSkeleton ? (
            <BoardSkeleton />
          ) : error && !current ? (
            <EmptyState
              className="card"
              icon={RefreshCw}
              title="Could not load the leaderboard"
              description={error}
              action={
                <Button variant="secondary" onClick={reload}>
                  <RefreshCw size={15} aria-hidden="true" /> Try again
                </Button>
              }
            />
          ) : current && !entries.length ? (
            <BoardEmpty data={current} period={period} scope={scope} isAuthed={isAuthed} />
          ) : current ? (
            <>
              {scope === 'college' && current.college && (
                <p className="flex items-center gap-2 text-sm text-muted">
                  <GraduationCap size={16} className="text-primary-fg" aria-hidden="true" />
                  Ranking students from <span className="font-semibold text-fg">{current.college}</span>
                </p>
              )}
              <Podium entries={entries} period={period} />
              <RankedList entries={entries} me={current.me} period={period} total={current.total} />
              <p className="text-center text-xs text-muted">
                Showing {formatNumber(entries.length)} of {pluralize(current.total, 'student')} · equal XP shares a rank
              </p>
            </>
          ) : null}
        </div>

        <aside className="space-y-5" aria-label="Your progress and XP rules">
          {isAuthed ? current?.me && <YourStanding me={current.me} entries={entries} period={period} /> : status !== 'loading' && <GuestCard />}
          <HowXpWorks />
          <Link
            to="/community?tab=stories"
            className="card card-hover group flex items-center gap-3 p-4 text-sm transition"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-warning/15 text-warning-fg">
              <Flame size={17} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Read the Retry Stories</span>
              <span className="block text-xs text-muted">How the top retriers got there, one fail at a time.</span>
            </span>
            <ArrowRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
