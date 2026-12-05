import { motion } from 'framer-motion';
import {
  ArrowDownUp,
  Building2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Layers,
  ListFilter,
  LogIn,
  RotateCcw,
  Search,
  SearchX,
  Target,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DailyChallengeCard } from '../components/practice/DailyChallengeCard.jsx';
import { StatusIcon } from '../components/practice/StatusIcon.jsx';
import { TrackSwitcher } from '../components/practice/TrackSwitcher.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Chip, DifficultyBadge, EmptyState } from '../components/ui/Chip.jsx';
import { ProgressBar, ProgressRing } from '../components/ui/ProgressRing.jsx';
import { Select } from '../components/ui/Select.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { cn, formatNumber, pluralize } from '../lib/utils.js';

const PAGE_SIZE = 20;

const SORTS = [
  { value: 'default', label: 'Recommended order' },
  { value: 'difficulty-asc', label: 'Easiest first' },
  { value: 'difficulty-desc', label: 'Hardest first' },
  { value: 'acceptance-desc', label: 'Highest acceptance' },
  { value: 'acceptance-asc', label: 'Lowest acceptance' },
  { value: 'popular', label: 'Most solved' },
  { value: 'title', label: 'Title A-Z' },
  { value: 'newest', label: 'Newest' },
];

const STATUSES = [
  { value: '', label: 'Any status' },
  { value: 'todo', label: 'To do' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'needs-retry', label: 'Needs retry' },
  { value: 'solved', label: 'Solved' },
];

const DIFF_BAR = {
  Easy: 'bg-success',
  Medium: 'bg-warning',
  Hard: 'bg-danger',
};

function useFilters() {
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get('q') || '',
    topic: params.get('topic') || '',
    difficulty: params.get('difficulty') || '',
    status: params.get('status') || '',
    company: params.get('company') || '',
    sort: params.get('sort') || 'default',
    page: Math.max(1, Number(params.get('page')) || 1),
    daily: params.get('daily') === '1',
  };
  const keys = { search: 'q' };

  const update = (patch) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          const key = keys[k] || k;
          if (v === '' || v == null || v === false || (k === 'sort' && v === 'default') || (k === 'page' && v === 1)) {
            next.delete(key);
          } else next.set(key, String(v));
        }
        if (!('page' in patch)) next.delete('page');
        return next;
      },
      { replace: true },
    );
  };

  const clear = () => setParams(new URLSearchParams(), { replace: true });
  return { filters, update, clear };
}

export default function Practice() {
  usePageTitle('Practice Library');
  const meta = useMeta();
  const { isAuthed } = useAuth();
  const navigate = useNavigate();
  const { filters, update, clear } = useFilters();
  const searchRef = useRef(null);

  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput.trim(), 300);

  useEffect(() => {
    if (debouncedSearch !== filters.search) update({ search: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    if (filters.search !== searchInput.trim()) setSearchInput(filters.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && !document.activeElement?.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const listParams = useMemo(() => {
    const p = { sort: filters.sort, page: filters.page, limit: PAGE_SIZE };
    if (filters.search) p.search = filters.search;
    if (filters.topic) p.topic = filters.topic;
    if (filters.difficulty) p.difficulty = filters.difficulty;
    if (filters.company) p.company = filters.company;
    if (filters.status && isAuthed) p.status = filters.status;
    return p;
  }, [filters.sort, filters.page, filters.search, filters.topic, filters.difficulty, filters.company, filters.status, isAuthed]);

  const list = useApi('/problems', { params: listParams, deps: [isAuthed] });
  const summary = useApi('/problems/summary', { deps: [isAuthed] });
  const daily = useApi('/problems/daily', { deps: [isAuthed] });

  useEffect(() => {
    const slug = daily.data?.daily?.problem?.slug;
    if (filters.daily && slug) navigate(`/problems/${slug}`, { replace: true });
  }, [filters.daily, daily.data, navigate]);

  const activeFilters = [
    filters.search && { key: 'search', label: `"${filters.search}"` },
    filters.topic && { key: 'topic', label: filters.topic },
    filters.difficulty && { key: 'difficulty', label: filters.difficulty },
    filters.status && isAuthed && { key: 'status', label: STATUSES.find((s) => s.value === filters.status)?.label },
    filters.company && { key: 'company', label: filters.company },
  ].filter(Boolean);

  const toggle = (key, value) => update({ [key]: filters[key] === value ? '' : value });

  return (
    <div className="mx-auto w-full max-w-none px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">Practice Library</p>
          <h1 className="mt-2 font-display text-[32px] font-bold leading-tight sm:text-[40px]">
            Pick a problem. <span className="text-gradient">Fail forward.</span>
          </h1>
          <p className="mt-2 max-w-xl text-muted">
            Original DSA problems in four languages. Every failed attempt is logged, queued for a retry and turned into XP when
            you finally crack it.
          </p>
        </div>
        <TrackSwitcher className="self-start lg:self-auto" />
      </header>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <DailyChallengeCard daily={daily.data?.daily} loading={daily.loading && !daily.data} />

          <section className="card p-4 sm:p-5" aria-label="Filters">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                <label htmlFor="problem-search" className="sr-only">
                  Search problems
                </label>
                <input
                  id="problem-search"
                  ref={searchRef}
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by title, topic or company"
                  className="input h-11 pl-10 pr-10"
                  autoComplete="off"
                  maxLength={80}
                />
                <span className="kbd pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:inline-flex" aria-hidden="true">
                  /
                </span>
              </div>
              <Select
                label="Sort problems"
                icon={ArrowDownUp}
                value={filters.sort}
                onChange={(v) => update({ sort: v })}
                options={SORTS}
                className="sm:w-56"
                selectClassName="h-11"
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-4">
              <div
                role="group"
                aria-label="Difficulty"
                className="col-span-2 flex h-10 items-center gap-1 rounded-xl border border-line bg-surface-2/50 p-1 md:col-span-1"
              >
                {['', ...meta.difficulties].map((d) => {
                  const active = filters.difficulty === d;
                  return (
                    <button
                      key={d || 'all'}
                      type="button"
                      aria-pressed={active}
                      onClick={() => update({ difficulty: d })}
                      className={cn(
                        'h-full flex-1 rounded-lg px-2 text-[13px] font-semibold transition-colors',
                        active
                          ? d === 'Easy'
                            ? 'bg-success/15 text-success-fg'
                            : d === 'Medium'
                              ? 'bg-warning/15 text-warning-fg'
                              : d === 'Hard'
                                ? 'bg-danger/15 text-danger-fg'
                                : 'bg-primary/15 text-primary-fg'
                          : 'text-muted hover:text-fg',
                      )}
                    >
                      {d || 'All'}
                    </button>
                  );
                })}
              </div>
              <Select
                label="Topic"
                icon={Layers}
                value={filters.topic}
                onChange={(v) => update({ topic: v })}
                options={[{ value: '', label: 'All topics' }, ...meta.topics.map((t) => ({ value: t, label: t }))]}
              />
              <Select
                label="Status"
                icon={Target}
                value={isAuthed ? filters.status : ''}
                onChange={(v) => update({ status: v })}
                options={STATUSES}
                disabled={!isAuthed}
                title={isAuthed ? undefined : 'Log in to filter by your progress'}
              />
              <Select
                label="Company"
                icon={Building2}
                value={filters.company}
                onChange={(v) => update({ company: v })}
                options={[{ value: '', label: 'All companies' }, ...meta.companies.map((c) => ({ value: c, label: c }))]}
                className="col-span-2 md:col-span-1"
              />
            </div>

            {activeFilters.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ListFilter size={15} className="text-muted" aria-hidden="true" />
                {activeFilters.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      if (f.key === 'search') setSearchInput('');
                      update({ [f.key]: '' });
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/12 px-2.5 py-0.5 text-xs font-medium text-primary-fg transition-colors hover:bg-primary/20"
                    aria-label={`Remove filter ${f.label}`}
                  >
                    {f.label}
                    <X size={12} aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    clear();
                  }}
                  className="text-xs font-medium text-muted underline-offset-2 hover:text-fg hover:underline"
                >
                  Clear all
                </button>
              </div>
            )}
          </section>

          <ProblemList
            data={list.data}
            loading={list.loading}
            error={list.error}
            onRetry={list.reload}
            onClear={() => {
              setSearchInput('');
              clear();
            }}
            hasFilters={activeFilters.length > 0}
          />

          {list.data && list.data.pages > 1 && (
            <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} limit={list.data.limit} onPage={(p) => {
              update({ page: p });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }} />
          )}
        </div>

        <aside className="space-y-5" aria-label="Your progress">
          <ProgressOverview summary={summary.data} loading={summary.loading && !summary.data} isAuthed={isAuthed} onStatus={(s) => update({ status: s })} />
          <TopicProgress summary={summary.data} loading={summary.loading && !summary.data} active={filters.topic} onPick={(t) => toggle('topic', t)} />
          <CompanyCloud summary={summary.data} active={filters.company} onPick={(c) => toggle('company', c)} />
        </aside>
      </div>
    </div>
  );
}

function ProblemList({ data, loading, error, onRetry, onClear, hasFilters }) {
  if (error && !data) {
    return (
      <div className="card">
        <EmptyState
          icon={RotateCcw}
          title="Couldn't load problems"
          description={`${error} Even fetching needs a retry sometimes.`}
          action={
            <Button onClick={onRetry} variant="secondary">
              <RotateCcw size={16} aria-hidden="true" /> Retry
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <section className="card overflow-hidden" aria-label="Problems" aria-busy={loading}>
      <div className="hidden grid-cols-[32px_minmax(0,1fr)_96px_100px_92px] gap-3 border-b border-line px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted sm:grid">
        <span aria-label="Status">
          <span aria-hidden="true">#</span>
        </span>
        <span>Problem</span>
        <span>Difficulty</span>
        <span>Acceptance</span>
        <span className="text-right">Attempts</span>
      </div>

      {!data && loading ? (
        <ul aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <li key={i} className="flex items-center gap-4 border-b border-line/60 px-5 py-4 last:border-0">
              <Skeleton className="h-5 w-5 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full" />
            </li>
          ))}
        </ul>
      ) : data?.items?.length ? (
        <ul className={cn('transition-opacity', loading && 'opacity-60')}>
          {data.items.map((p, i) => (
            <ProblemRow key={p.id} problem={p} index={i} />
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={SearchX}
          title={hasFilters ? 'No problems match these filters' : 'No problems yet'}
          description={hasFilters ? 'Loosen a filter or two and try again.' : 'Run the seed script to load the problem set.'}
          action={
            hasFilters && (
              <Button variant="secondary" onClick={onClear}>
                Clear filters
              </Button>
            )
          }
        />
      )}
    </section>
  );
}

function ProblemRow({ problem: p, index }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 12) * 0.025, duration: 0.25 }}
      className="border-b border-line/60 last:border-0"
    >
      <Link
        to={`/problems/${p.slug}`}
        className="group grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2/60 focus-visible:bg-surface-2/60 focus-visible:outline-offset-[-2px] sm:grid-cols-[32px_minmax(0,1fr)_96px_100px_92px] sm:px-5"
      >
        <StatusIcon status={p.status} />
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden font-mono text-xs text-muted sm:inline">{p.order}.</span>
            <span className="truncate font-medium transition-colors group-hover:text-primary-fg">{p.title}</span>
            {p.isDaily && (
              <Chip className="border-warning/35 bg-warning/10 text-warning-fg">
                <Flame size={11} aria-hidden="true" /> Daily
              </Chip>
            )}
            {p.status === 'needs-retry' && (
              <Chip className="border-warning/35 bg-warning/10 text-warning-fg">
                <RotateCcw size={11} aria-hidden="true" /> Retry
              </Chip>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            {p.topics.map((t) => (
              <span key={t} className="rounded-md bg-surface-2 px-1.5 py-0.5">
                {t}
              </span>
            ))}
            {p.companyTags.length > 0 && (
              <span className="hidden items-center gap-1 md:inline-flex">
                <Building2 size={12} aria-hidden="true" />
                {p.companyTags.slice(0, 3).join(', ')}
                {p.companyTags.length > 3 && ` +${p.companyTags.length - 3}`}
              </span>
            )}
          </div>
        </div>
        <span className="justify-self-end sm:justify-self-start">
          <DifficultyBadge difficulty={p.difficulty} />
        </span>
        <span className="hidden font-mono text-sm text-muted sm:block">{p.acceptance == null ? '—' : `${p.acceptance}%`}</span>
        <span className="hidden text-right font-mono text-sm sm:block">
          {p.attempts > 0 ? (
            <span className={p.status === 'solved' ? 'text-success-fg' : 'text-warning-fg'}>#{p.attempts}</span>
          ) : (
            <span className="text-muted/60">—</span>
          )}
        </span>
      </Link>
    </motion.li>
  );
}

function Pagination({ page, pages, total, limit, onPage }) {
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="flex flex-col items-center justify-between gap-3 sm:flex-row" aria-label="Pagination">
      <p className="meta">
        Showing <span className="font-mono text-fg">{from}</span>–<span className="font-mono text-fg">{to}</span> of{' '}
        <span className="font-mono text-fg">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft size={17} aria-hidden="true" />
        </Button>
        {nums.map((n, i) => (
          <span key={n} className="flex items-center">
            {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
            <button
              type="button"
              onClick={() => onPage(n)}
              aria-current={n === page ? 'page' : undefined}
              className={cn(
                'h-8 min-w-8 rounded-lg px-2 font-mono text-sm transition-colors',
                n === page ? 'bg-gradient-brand text-white' : 'text-muted hover:bg-surface-2 hover:text-fg',
              )}
            >
              {n}
            </button>
          </span>
        ))}
        <Button variant="ghost" size="icon-sm" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page">
          <ChevronRight size={17} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

function ProgressOverview({ summary, loading, isAuthed, onStatus }) {
  if (loading) {
    return (
      <div className="card p-5" aria-hidden="true">
        <div className="flex items-center gap-4">
          <Skeleton className="h-28 w-28 rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3" />
            <Skeleton className="h-3" />
            <Skeleton className="h-3" />
          </div>
        </div>
      </div>
    );
  }
  if (!summary) return null;
  return (
    <section className="card p-5">
      <h2 className="font-display text-base font-semibold">Your progress</h2>
      <div className="mt-4 flex items-center gap-5">
        <ProgressRing value={summary.solved} max={summary.total || 1} size={112} stroke={9} label={`${summary.solved} of ${summary.total} solved`}>
          <div>
            <div className="font-mono text-2xl font-bold leading-none">{formatNumber(summary.solved)}</div>
            <div className="mt-1 text-[11px] text-muted">of {summary.total} solved</div>
          </div>
        </ProgressRing>
        <ul className="min-w-0 flex-1 space-y-2.5">
          {summary.byDifficulty.map((d) => (
            <li key={d.difficulty}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium">{d.difficulty}</span>
                <span className="font-mono text-muted">
                  {d.solved}/{d.total}
                </span>
              </div>
              <ProgressBar value={d.solved} max={d.total || 1} height={6} barClassName={DIFF_BAR[d.difficulty]} label={`${d.difficulty} solved`} />
            </li>
          ))}
        </ul>
      </div>
      {isAuthed ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onStatus('needs-retry')}
            className="rounded-xl border border-warning/25 bg-warning/8 px-3 py-2 text-left transition-colors hover:bg-warning/15"
          >
            <span className="block font-mono text-lg font-bold text-warning-fg">{summary.needsRetry}</span>
            <span className="text-xs text-muted">{summary.needsRetry === 1 ? 'needs a retry' : 'need a retry'}</span>
          </button>
          <button
            type="button"
            onClick={() => onStatus('attempted')}
            className="rounded-xl border border-primary/25 bg-primary/8 px-3 py-2 text-left transition-colors hover:bg-primary/15"
          >
            <span className="block font-mono text-lg font-bold text-primary-fg">{summary.attempted}</span>
            <span className="text-xs text-muted">in progress</span>
          </button>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-line bg-surface-2/60 p-3 text-sm">
          <p className="text-muted">Log in to track solved problems, attempts and your Retry Queue.</p>
          <Button to="/login" size="sm" variant="subtle" className="mt-2">
            <LogIn size={15} aria-hidden="true" /> Log in
          </Button>
        </div>
      )}
    </section>
  );
}

function TopicProgress({ summary, loading, active, onPick }) {
  if (loading) {
    return (
      <div className="card space-y-3 p-5" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-3" />
        ))}
      </div>
    );
  }
  if (!summary) return null;
  return (
    <section className="card p-5">
      <h2 className="font-display text-base font-semibold">Topics</h2>
      <ul className="mt-3 space-y-1">
        {summary.byTopic.map((t) => {
          const isActive = active === t.topic;
          return (
            <li key={t.topic}>
              <button
                type="button"
                onClick={() => onPick(t.topic)}
                aria-pressed={isActive}
                disabled={!t.total}
                className={cn(
                  'w-full rounded-lg px-2 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                  isActive ? 'bg-primary/12' : 'hover:bg-surface-2',
                )}
              >
                <div className="mb-1 flex items-center justify-between text-[13px]">
                  <span className={cn('font-medium', isActive && 'text-primary-fg')}>{t.topic}</span>
                  <span className="font-mono text-xs text-muted">
                    {t.solved}/{t.total}
                  </span>
                </div>
                <ProgressBar value={t.solved} max={t.total || 1} height={4} label={`${t.topic} solved`} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CompanyCloud({ summary, active, onPick }) {
  if (!summary?.companies?.length) return null;
  return (
    <section className="card p-5">
      <h2 className="font-display text-base font-semibold">Asked at</h2>
      <p className="meta mt-0.5">{pluralize(summary.companies.length, 'company', 'companies')} in the tag set</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {summary.companies.map((c) => (
          <Chip
            key={c.name}
            as="button"
            type="button"
            active={active === c.name}
            aria-pressed={active === c.name}
            onClick={() => onPick(c.name)}
            className="cursor-pointer hover:border-primary/40 hover:text-fg"
          >
            {c.name}
            <span className="font-mono text-[10px] opacity-70">{c.count}</span>
          </Chip>
        ))}
      </div>
    </section>
  );
}
