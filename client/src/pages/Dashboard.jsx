import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  ChevronRight,
  Code2,
  Flame,
  RotateCcw,
  ShieldCheck,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link } from 'react-router-dom';
import { DailyChallengeCard } from '../components/practice/DailyChallengeCard.jsx';
import { BadgeIcon } from '../components/gamification/BadgeIcon.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Chip, DifficultyBadge, EmptyState } from '../components/ui/Chip.jsx';
import { Heatmap } from '../components/ui/Heatmap.jsx';
import { ProgressBar, ProgressRing } from '../components/ui/ProgressRing.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { axisTick, useChartTheme } from '../lib/chartTheme.js';
import { cn, dueLabel, formatDate, formatNumber, pluralize, timeAgo } from '../lib/utils.js';
import { VERDICT_STYLES } from '../lib/utils.js';

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function StatPill({ icon: Icon, label, value, tone }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-[13px]', tone || 'text-muted')}>
      <Icon size={14} aria-hidden="true" />
      <span className="font-medium">{label}</span>
      <span className="font-mono font-bold text-fg">{value}</span>
    </span>
  );
}

function RetryQueueCard({ items, dueCount, loading }) {
  return (
    <motion.section {...fadeUp} transition={{ delay: 0.08 }} className="card flex h-full flex-col p-5" aria-labelledby="retry-queue-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="retry-queue-title" className="card-title flex items-center gap-2">
          <RotateCcw size={18} className="text-warning-fg" aria-hidden="true" /> Retry Queue
        </h2>
        {dueCount > 0 && (
          <Chip className="border-warning/40 bg-warning/15 text-warning-fg">{pluralize(dueCount, 'due retry')}</Chip>
        )}
      </div>
      <p className="meta mt-1">Failed problems come back on a 1-3-7 day schedule. Retry them while they're fresh.</p>
      {loading ? (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : items.length ? (
        <ul className="mt-4 flex-1 space-y-2">
          {items.slice(0, 4).map((item) => (
            <li key={item.id}>
              <Link
                to={item.href}
                className={cn(
                  'group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors',
                  item.due ? 'border-warning/30 bg-warning/[0.06] hover:bg-warning/10' : 'border-line bg-surface-2/40 hover:bg-surface-2/80',
                )}
              >
                <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', item.due ? 'bg-warning/15 text-warning-fg' : 'bg-surface-2 text-muted')}>
                  <RotateCcw size={16} className={item.due ? 'animate-[spin_3s_linear_infinite]' : ''} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-sm font-semibold group-hover:text-primary-fg">{item.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {item.kind === 'aptitude' ? 'Aptitude' : 'DSA'} · failed {item.failCount || item.failedAttempts || 1}× · {dueLabel(item.nextRetryDate)}
                  </span>
                </span>
                <DifficultyBadge difficulty={item.difficulty} className="hidden sm:inline-flex" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          className="flex-1 py-8"
          icon={Target}
          title="Queue is empty"
          description="Fail at something and it lands here, ready for your comeback."
        />
      )}
      {items.length > 4 && (
        <Button to="/retry-queue" variant="ghost" size="sm" className="mt-3 self-start">
          View all {items.length} <ArrowRight size={14} aria-hidden="true" />
        </Button>
      )}
    </motion.section>
  );
}

function YouCard({ user, dashboard }) {
  const resilienceMax = 500;
  return (
    <motion.section {...fadeUp} transition={{ delay: 0.12 }} className="card relative overflow-hidden p-5" aria-labelledby="you-title">
      <div className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
      <h2 id="you-title" className="card-title flex items-center gap-2">
        <Flame size={18} className="text-warning" aria-hidden="true" /> Your momentum
      </h2>
      <div className="mt-4 flex items-center justify-around gap-2">
        <div className="flex flex-col items-center gap-1.5">
          <ProgressRing value={user.level?.progress || 0} size={104} stroke={9} label="Level progress">
            <div className="text-center">
              <p className="font-display text-2xl font-bold leading-none">{user.level?.level}</p>
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-muted">Level</p>
            </div>
          </ProgressRing>
          <p className="max-w-[110px] truncate text-center text-xs font-medium text-primary-fg">{user.level?.title}</p>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <ProgressRing
            value={Math.min(user.resilienceScore || 0, resilienceMax)}
            max={resilienceMax}
            size={104}
            stroke={9}
            colors={['#FFB020', '#FF4D6D']}
            label="Resilience Score"
          >
            <div className="text-center">
              <p className="font-display text-2xl font-bold leading-none">{formatNumber(user.resilienceScore || 0)}</p>
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-muted">Resilience</p>
            </div>
          </ProgressRing>
          <p className="text-xs text-muted">{user.xp} XP total</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          { icon: Flame, label: 'Streak', value: `${user.streak || 0}d`, tone: 'text-warning-fg' },
          { icon: BookOpenCheck, label: 'Solved', value: user.solvedCount || 0, tone: 'text-success-fg' },
          { icon: Activity, label: 'Judged', value: dashboard?.judged ?? '–', tone: 'text-cyan' },
        ].map(({ icon: Icon, label, value, tone }) => (
          <div key={label} className="rounded-xl border border-line bg-surface-2/50 px-2 py-2.5">
            <Icon size={15} className={cn('mx-auto', tone)} aria-hidden="true" />
            <p className="mt-1 font-mono text-base font-bold">{formatNumber(value)}</p>
            <p className="text-[11px] text-muted">{label}</p>
          </div>
        ))}
      </div>
      {dashboard?.accuracy != null && (
        <p className="meta mt-3 flex items-center justify-center gap-1.5">
          <Target size={13} aria-hidden="true" /> {dashboard.accuracy}% first-try accuracy across {pluralize(dashboard.judged, 'judged answer')}
        </p>
      )}
    </motion.section>
  );
}

function TopicProgress({ topics }) {
  const rows = (topics || []).filter((t) => t.total > 0);
  if (!rows.length) return null;
  return (
    <motion.section {...fadeUp} transition={{ delay: 0.16 }} className="card p-5" aria-labelledby="topics-title">
      <h2 id="topics-title" className="card-title">Topic progress</h2>
      <p className="meta mt-1">How much of each DSA topic you've cracked.</p>
      <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {rows.map((t) => {
          const pct = t.total ? Math.round((t.solved / t.total) * 100) : 0;
          return (
            <li key={t.topic}>
              <div className="mb-1 flex items-baseline justify-between text-[13px]">
                <span className="font-medium">{t.topic}</span>
                <span className="font-mono text-xs text-muted">
                  {t.solved}/{t.total} · {pct}%
                </span>
              </div>
              <ProgressBar value={t.solved} max={t.total} height={7} label={`${t.topic} progress`} />
            </li>
          );
        })}
      </ul>
    </motion.section>
  );
}

function FailureInsights({ insights }) {
  const chart = useChartTheme();
  const rows = (insights?.topics || []).slice(0, 8);
  if (!rows.length) return null;
  return (
    <motion.section {...fadeUp} transition={{ delay: 0.2 }} className="card p-5" aria-labelledby="insights-title">
      <h2 id="insights-title" className="card-title flex items-center gap-2">
        <TrendingUp size={18} className="text-danger-fg" aria-hidden="true" /> Failure insights
      </h2>
      <p className="meta mt-1">
        {insights.weakest ? (
          <>
            You stumble most on <span className="font-semibold text-fg">{insights.weakest.topic}</span> — every fail there is data. Put it in your Retry Queue.
          </>
        ) : (
          'Topics where your failed attempts concentrate. Failures are data — aim your retries here.'
        )}
      </p>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }} barCategoryGap="28%">
            <CartesianGrid stroke={chart.grid} horizontal={false} />
            <XAxis type="number" tick={axisTick(chart)} tickLine={false} axisLine={false} allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="topic"
              width={110}
              tick={axisTick(chart, 11)}
              tickLine={false}
              axisLine={false}
              interval={0}
            />
            <Tooltip
              cursor={{ fill: chart.cursor }}
              contentStyle={{
                background: 'var(--ro-surface)',
                border: '1px solid var(--ro-line-strong)',
                borderRadius: 12,
                fontSize: 13,
              }}
              labelStyle={{ color: 'var(--ro-fg)', fontWeight: 600 }}
              formatter={(v, _n, item) => [`${v} failed ${v === 1 ? 'attempt' : 'attempts'}`, item.payload.track === 'aptitude' ? 'Aptitude' : 'Coding']}
            />
            <Bar dataKey="fails" radius={[0, 6, 6, 0]} maxBarSize={18}>
              {rows.map((row) => (
                <Cell key={row.topic} fill={row.track === 'aptitude' ? '#22D3EE' : '#FF4D6D'} fillOpacity={0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex gap-4 text-[11px] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-[#FF4D6D]" /> Coding fails</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-[#22D3EE]" /> Aptitude misses</span>
      </div>
    </motion.section>
  );
}

function Recommended({ items, loading }) {
  return (
    <motion.section {...fadeUp} transition={{ delay: 0.24 }} className="card p-5" aria-labelledby="recommended-title">
      <div className="flex items-center justify-between">
        <h2 id="recommended-title" className="card-title flex items-center gap-2">
          <Zap size={18} className="text-primary-fg" aria-hidden="true" /> Recommended for you
        </h2>
        <Link to="/practice" className="text-[13px] font-medium text-primary-fg hover:underline">
          All problems
        </Link>
      </div>
      {loading ? (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : items?.length ? (
        <ul className="mt-4 divide-y divide-line">
          {items.map((p) => (
            <li key={p.id || p.slug}>
              <Link to={`/problems/${p.slug}`} className="group flex items-center gap-3 py-2.5">
                <StatusDot status={p.status} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium group-hover:text-primary-fg">{p.title}</span>
                  <span className="mt-0.5 flex flex-wrap gap-1.5">
                    {p.topics?.slice(0, 2).map((t) => (
                      <span key={t} className="text-[11px] text-muted">{t}</span>
                    ))}
                  </span>
                </span>
                <DifficultyBadge difficulty={p.difficulty} />
                <ChevronRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="meta mt-4">Nothing left to recommend — you may have solved everything. Impressive.</p>
      )}
    </motion.section>
  );
}

function StatusDot({ status }) {
  const styles = {
    solved: 'bg-success',
    attempted: 'bg-warning',
    'needs-retry': 'bg-danger',
    todo: 'bg-line-strong',
  };
  return <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', styles[status] || styles.todo)} aria-label={status} />;
}

function RecentSubmissions({ items }) {
  if (!items?.length) return null;
  return (
    <motion.section {...fadeUp} transition={{ delay: 0.28 }} className="card p-5" aria-labelledby="recent-title">
      <h2 id="recent-title" className="card-title flex items-center gap-2">
        <Code2 size={18} className="text-cyan" aria-hidden="true" /> Recent submissions
      </h2>
      <ul className="mt-4 divide-y divide-line">
        {items.map((s) => (
          <li key={s.id} className="flex items-center gap-3 py-2.5">
            <span className={cn('w-32 shrink-0 text-[13px] font-semibold', VERDICT_STYLES[s.verdict] || 'text-muted')}>
              {s.verdict}
            </span>
            <Link to={`/problems/${s.problem.slug}`} className="min-w-0 flex-1 truncate text-sm hover:text-primary-fg">
              {s.problem.title}
            </Link>
            <span className="hidden shrink-0 text-xs text-muted sm:inline">
              {s.language} · #{s.attemptNumber} · {s.runtime != null ? `${s.runtime}ms` : ''} · {timeAgo(s.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    </motion.section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const { data, loading } = useApi('/users/me/dashboard');

  if (loading && !data) return <DashboardSkeleton />;

  const firstName = (user?.name || 'there').split(' ')[0];
  const earnedBadges = user?.badges || [];

  return (
    <div className="mx-auto max-w-none px-4 py-8 sm:px-6">
      <motion.header {...fadeUp} className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
            <CalendarDays size={14} aria-hidden="true" /> {formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="section-title mt-1">
            {greeting()}, <span className="text-gradient">{firstName}.</span>
          </h1>
          <p className="meta mt-1">Every retry is rep counted. Here's your comeback board.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatPill icon={Flame} label="Streak" value={`${user?.streak || 0}d`} tone="text-warning-fg" />
          <StatPill icon={ShieldCheck} label="Resilience" value={formatNumber(user?.resilienceScore || 0)} tone="text-success-fg" />
          <StatPill icon={BookOpenCheck} label="Solved" value={user?.solvedCount || 0} tone="text-fg" />
        </div>
      </motion.header>

      <DailyChallengeCard daily={data?.daily} loading={loading} className="mb-6" />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <RetryQueueCard items={data?.retryQueue || []} dueCount={data?.dueCount || 0} loading={loading} />
          <Recommended items={data?.recommended || []} loading={loading} />
          <RecentSubmissions items={data?.recent || []} />
        </div>
        <div className="space-y-5">
          <YouCard user={user} dashboard={data} />
          {earnedBadges.length > 0 && (
            <motion.section {...fadeUp} transition={{ delay: 0.3 }} className="card p-5" aria-labelledby="badges-title">
              <h2 id="badges-title" className="card-title">Recent badges</h2>
              <ul className="mt-3 flex flex-wrap gap-3">
                {earnedBadges.slice(-6).reverse().map((badge) => (
                  <li key={badge.id} title={`${badge.name} — ${badge.description}`}>
                    <BadgeIcon badge={badge} size={44} />
                  </li>
                ))}
              </ul>
              <Link to="/profile" className="meta mt-3 inline-flex items-center gap-1 font-medium text-primary-fg hover:underline">
                All badges <ArrowRight size={12} aria-hidden="true" />
              </Link>
            </motion.section>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <TopicProgress topics={data?.topics} />
        <FailureInsights insights={data?.insights} />
      </div>

      <motion.section {...fadeUp} transition={{ delay: 0.34 }} className="card mt-5 p-5" aria-labelledby="heatmap-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="heatmap-title" className="card-title flex items-center gap-2">
            <Activity size={18} className="text-primary-fg" aria-hidden="true" /> Activity heatmap
          </h2>
          <Link to="/profile" className="text-[13px] font-medium text-primary-fg hover:underline">
            Full profile
          </Link>
        </div>
        <Heatmap days={data?.heatmap || []} weeks={26} className="mt-4" />
      </motion.section>
    </div>
  );
}
