import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Flame,
  Hash,
  HeartHandshake,
  Lightbulb,
  MessagesSquare,
  PenSquare,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
  TrendingUp,
  Trophy,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { NewPostModal } from '../components/community/NewPostModal.jsx';
import { AttemptMeter, AuthorLine, VerifiedChip } from '../components/community/PostBits.jsx';
import { PostCard, PostCardSkeleton } from '../components/community/PostCard.jsx';
import { FeedError } from '../components/community/ProblemDiscussion.jsx';
import { RankBadge } from '../components/leaderboard/RankBadge.jsx';
import { AnimatedCounter } from '../components/ui/AnimatedCounter.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/Chip.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useFeed } from '../hooks/useFeed.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { postPath, storyVerdict, tagLabel, toPlainText } from '../lib/community.js';
import { cn, compactNumber, pluralize } from '../lib/utils.js';

const SECTIONS = {
  discussions: { kind: 'thread', label: 'Discussions', icon: MessagesSquare, noun: 'discussion', plural: 'discussions' },
  stories: { kind: 'story', label: 'Retry Stories', icon: Flame, noun: 'Retry Story', plural: 'Retry Stories' },
};

const SORTS = [
  { value: 'latest', label: 'Latest', icon: Clock },
  { value: 'top', label: 'Top', icon: TrendingUp },
];

const STAT_TILES = [
  { key: 'threads', label: 'Discussions', hint: 'Doubts, placement tips and debates', icon: MessagesSquare, tone: 'text-primary-fg', bg: 'bg-primary/15' },
  { key: 'stories', label: 'Retry Stories', hint: 'Comebacks shared by students', icon: Flame, tone: 'text-warning-fg', bg: 'bg-warning/15' },
  { key: 'retriesCelebrated', label: 'Retries celebrated', hint: 'Failed attempts that turned into wins', icon: RotateCcw, tone: 'text-success-fg', bg: 'bg-success/15' },
  { key: 'averageAttempts', label: 'Avg. attempts to crack', hint: 'Across shared Retry Stories', icon: Target, tone: 'text-cyan', bg: 'bg-cyan/15', decimals: 1 },
];

const GUIDELINES = [
  { icon: Lightbulb, title: 'Hints before spoilers', text: "Nudge, don't solve. Full solutions live in each problem's Solutions tab." },
  { icon: HeartHandshake, title: 'Celebrate attempts', text: 'A Wrong Answer is data. Cheer the retry, not just the Accepted.' },
  { icon: ShieldCheck, title: 'Be kind', text: 'Everyone here failed first. No gatekeeping, no flexing.' },
];

/** Feed filters live in the URL so they survive reloads and can be shared. */
function useCommunityParams() {
  const [params, setParams] = useSearchParams();
  const state = {
    section: params.get('tab') === 'stories' ? 'stories' : 'discussions',
    sort: params.get('sort') === 'top' ? 'top' : 'latest',
    q: params.get('q') || '',
    tag: params.get('tag') || '',
    mine: params.get('mine') === '1',
  };

  const update = (patch, { replace = true } = {}) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(patch)) {
          const isDefault =
            value === '' || value == null || value === false || (key === 'tab' && value === 'discussions') || (key === 'sort' && value === 'latest');
          if (isDefault) next.delete(key);
          else next.set(key, value === true ? '1' : String(value));
        }
        return next;
      },
      { replace },
    );
  };

  return { params, state, update };
}

function StatsBand({ stats, loading }) {
  return (
    <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {STAT_TILES.map((tile, index) => (
        <motion.div
          key={tile.key}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.06, duration: 0.3 }}
          className="card flex items-center gap-3 p-4"
          title={tile.hint}
        >
          <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', tile.bg, tile.tone)}>
            <tile.icon size={19} aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="mt-1 truncate text-[13px] text-muted">{tile.label}</dt>
            <dd className="font-mono text-2xl font-bold leading-none">
              {loading ? (
                <span className="skeleton inline-block h-6 w-12 align-middle" />
              ) : (
                <AnimatedCounter value={stats?.[tile.key] ?? 0} decimals={tile.decimals || 0} />
              )}
            </dd>
          </div>
        </motion.div>
      ))}
    </dl>
  );
}

function StoriesIntro({ onShare }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4 flex flex-col gap-3 rounded-2xl border border-warning/25 bg-gradient-to-r from-warning/[0.08] via-transparent to-success/[0.08] p-4 sm:flex-row sm:items-center"
    >
      <AttemptMeter attempts={4} size="sm" className="shrink-0" />
      <p className="flex-1 text-[14px] text-muted">
        <span className="font-semibold text-fg">Every story here started with a Wrong Answer.</span> Stories marked{' '}
        <span className="inline-flex items-center gap-0.5 font-semibold text-success-fg">
          <BadgeCheck size={13} aria-hidden="true" /> Verified
        </span>{' '}
        match the author&apos;s real submission history.
      </p>
      <Button size="sm" variant="secondary" onClick={onShare} className="self-start sm:self-auto">
        <Flame size={14} className="text-warning" aria-hidden="true" /> Share yours
      </Button>
    </motion.div>
  );
}

function TagChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-0.5 rounded-full border px-3 py-1 text-[13px] font-medium transition',
        active ? 'border-primary/60 bg-primary/15 text-primary-fg' : 'border-line bg-surface/60 text-muted hover:border-line-strong hover:text-fg',
      )}
    >
      {children}
    </button>
  );
}

function WeeklyTop() {
  const { data, loading, error } = useApi('/leaderboard', { params: { period: 'weekly', limit: 5 } });
  const entries = data?.entries || [];
  return (
    <section className="card p-5" aria-labelledby="weekly-top-heading">
      <h2 id="weekly-top-heading" className="flex items-center gap-2 font-display text-base font-bold">
        <Trophy size={17} className="text-warning" aria-hidden="true" /> Top retriers this week
      </h2>
      {loading && !data ? (
        <ul className="mt-3 space-y-2.5" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-2">
              <div className="skeleton h-7 w-7 rounded-full" />
              <div className="skeleton h-3.5 flex-1" />
              <div className="skeleton h-3.5 w-10" />
            </li>
          ))}
        </ul>
      ) : error && !data ? (
        <p className="meta mt-3">{error}</p>
      ) : entries.length === 0 ? (
        <p className="meta mt-3">Nobody has earned XP this week yet. Solve one problem and you are on the board.</p>
      ) : (
        <ol className="mt-3 space-y-1">
          {entries.map((entry) => (
            <li key={entry.user.id} className={cn('flex items-center gap-3 rounded-xl px-2 py-1.5', entry.isMe && 'bg-primary/10')}>
              <RankBadge rank={entry.rank} size={26} />
              <Avatar user={entry.user} size={30} />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold">
                  {entry.user.name}
                  {entry.isMe && <span className="ml-1 text-xs font-medium text-primary-fg">(you)</span>}
                </p>
                <p className="truncate text-xs text-muted">{entry.user.college || entry.user.levelTitle}</p>
              </div>
              <span className="font-mono text-[13px] font-semibold">
                {compactNumber(entry.xp)}
                <span className="ml-0.5 text-[11px] font-medium text-muted">XP</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <Link to="/leaderboard" className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-primary-fg hover:underline">
        Full leaderboard <ArrowRight size={13} aria-hidden="true" />
      </Link>
    </section>
  );
}

function FeaturedStory({ post }) {
  return (
    <section className="card border-gradient relative overflow-hidden p-5" aria-labelledby="featured-story-heading">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-warning/20 blur-3xl" aria-hidden="true" />
      <p id="featured-story-heading" className="relative flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-warning-fg">
        <Flame size={13} aria-hidden="true" /> Comeback spotlight
      </p>
      <div className="relative mt-3 flex items-baseline gap-2">
        <span className="bg-gradient-to-b from-warning to-success bg-clip-text font-display text-[40px] font-bold leading-none text-transparent">
          {post.attempts}
        </span>
        <span className="text-sm text-muted">attempts · {storyVerdict(post.attempts)}</span>
      </div>
      <AttemptMeter attempts={post.attempts} size="sm" className="relative mt-2" />
      <h3 className="relative mt-3 font-display text-[17px] font-semibold leading-snug">
        <Link to={postPath(post)} className="rounded transition-colors hover:text-primary-fg">
          {post.title}
        </Link>
      </h3>
      <p className="relative mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-muted">{toPlainText(post.content)}</p>
      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2">
        <AuthorLine author={post.author} createdAt={post.createdAt} size={28} showCollege={false} />
        {post.verified && <VerifiedChip />}
      </div>
    </section>
  );
}

function Guidelines() {
  return (
    <section className="card p-5" aria-labelledby="guidelines-heading">
      <h2 id="guidelines-heading" className="font-display text-base font-bold">
        How we retry together
      </h2>
      <ul className="mt-3 space-y-3">
        {GUIDELINES.map((rule) => (
          <li key={rule.title} className="flex gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary-fg">
              <rule.icon size={16} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold">{rule.title}</p>
              <p className="text-[13px] leading-snug text-muted">{rule.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Community() {
  const { user, status, isAuthed } = useAuth();
  const { communityTags = [] } = useMeta();
  const navigate = useNavigate();
  const location = useLocation();
  const { params, state, update } = useCommunityParams();
  const section = SECTIONS[state.section];
  usePageTitle(state.section === 'stories' ? 'Retry Stories' : 'Community');

  const stats = useApi('/comments/stats');
  const [composer, setComposer] = useState({ open: false, kind: 'thread', problem: null });
  const [freshId, setFreshId] = useState(null);
  const searchRef = useRef(null);

  const [searchInput, setSearchInput] = useState(state.q);
  const debouncedSearch = useDebounce(searchInput.trim(), 300);

  useEffect(() => {
    if (debouncedSearch !== state.q) update({ q: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    if (state.q !== searchInput.trim()) setSearchInput(state.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.q]);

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

  const mine = state.mine && isAuthed;
  const feed = useFeed(
    {
      kind: section.kind,
      sort: state.sort,
      preview: '1',
      ...(state.q && { q: state.q }),
      ...(state.tag && { tag: state.tag }),
      ...(mine && { author: user.id }),
    },
    { enabled: !(state.mine && status === 'loading'), limit: 12 },
  );

  // Deep links such as /community?compose=1&kind=story&problem=slug open the composer.
  useEffect(() => {
    if (params.get('compose') !== '1' || status === 'loading') return;
    if (status !== 'authed') {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
      return;
    }
    const kindParam = params.get('kind');
    const kind = kindParam === 'story' || (kindParam !== 'thread' && state.section === 'stories') ? 'story' : 'thread';
    setComposer({ open: true, kind, problem: params.get('problem') || null });
    update({ compose: '', kind: '', problem: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, status]);

  const openComposer = (kind) => {
    if (!isAuthed) {
      const next = `/community?${kind === 'story' ? 'tab=stories&' : ''}compose=1&kind=${kind}`;
      navigate(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    setComposer({ open: true, kind, problem: null });
  };

  const hasFilters = Boolean(state.q || state.tag || mine);
  const clearFilters = () => {
    setSearchInput('');
    update({ q: '', tag: '', mine: false });
  };

  const onSaved = (post) => {
    setFreshId(post.id);
    stats.reload();
    const target = post.kind === 'story' ? 'stories' : 'discussions';
    if (target === state.section && !state.q && !state.tag && state.sort === 'latest') {
      feed.prependItem(post);
    } else {
      setSearchInput('');
      update({ tab: target, q: '', tag: '', sort: 'latest' }, { replace: false });
    }
  };

  const sameKind = feed.items.length === 0 || feed.items[0].kind === section.kind;
  const showSkeleton = feed.loading && (feed.items.length === 0 || !sameKind);
  const sectionTabs = [
    { id: 'discussions', label: 'Discussions', icon: MessagesSquare, count: stats.data?.threads },
    { id: 'stories', label: 'Retry Stories', icon: Flame, count: stats.data?.stories },
  ];

  return (
    <div className="mx-auto w-full max-w-none px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">Community</p>
          <h1 className="mt-2 font-display text-[32px] font-bold leading-tight sm:text-[40px]">
            Fail together. <span className="text-gradient">Crack it together.</span>
          </h1>
          <p className="mt-2 max-w-2xl text-muted">
            Ask doubts, swap placement tips and share the Retry Stories behind your wins. Every Accepted here started as a Wrong Answer.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => openComposer('thread')}>
            <PenSquare size={16} aria-hidden="true" /> Start a discussion
          </Button>
          <Button variant="secondary" onClick={() => openComposer('story')}>
            <Flame size={16} className="text-warning" aria-hidden="true" /> Share a Retry Story
          </Button>
        </div>
      </header>

      <StatsBand stats={stats.data} loading={stats.loading && !stats.data} />

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0" aria-labelledby="community-feed-heading">
          <h2 id="community-feed-heading" className="sr-only">
            {section.label}
          </h2>
          <Tabs tabs={sectionTabs} value={state.section} onChange={(id) => update({ tab: id }, { replace: false })} ariaLabel="Community sections" />

          {state.section === 'stories' && <StoriesIntro onShare={() => openComposer('story')} />}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="community-search" className="sr-only">
                Search {section.label}
              </label>
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                id="community-search"
                ref={searchRef}
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={`Search ${section.label.toLowerCase()}…`}
                className="input h-10 pl-10 pr-10"
                autoComplete="off"
                maxLength={80}
              />
              <span className="kbd pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:inline-flex" aria-hidden="true">
                /
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isAuthed && (
                <button
                  type="button"
                  aria-pressed={mine}
                  onClick={() => update({ mine: !mine })}
                  className={cn(
                    'inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium transition',
                    mine ? 'border-primary/60 bg-primary/15 text-primary-fg' : 'border-line bg-surface/60 text-muted hover:border-line-strong hover:text-fg',
                  )}
                >
                  <UserRound size={14} aria-hidden="true" /> My posts
                </button>
              )}
              <Segmented options={SORTS} value={state.sort} onChange={(value) => update({ sort: value })} ariaLabel="Sort posts" />
            </div>
          </div>

          {communityTags.length > 0 && (
            <div
              className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
              role="group"
              aria-label="Filter by tag"
            >
              <TagChip active={!state.tag} onClick={() => update({ tag: '' })}>
                All topics
              </TagChip>
              {communityTags.map((tag) => (
                <TagChip key={tag} active={state.tag === tag} onClick={() => update({ tag: state.tag === tag ? '' : tag })}>
                  <Hash size={12} aria-hidden="true" />
                  {tagLabel(tag)}
                </TagChip>
              ))}
            </div>
          )}

          <div className="mt-4 flex min-h-[28px] flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <p aria-live="polite">
              {showSkeleton ? (
                'Loading…'
              ) : (
                <>
                  {pluralize(feed.total, section.noun, section.plural)}
                  {state.q && (
                    <>
                      {' '}
                      matching “<span className="text-fg">{state.q}</span>”
                    </>
                  )}
                  {state.tag && (
                    <>
                      {' '}
                      in <span className="text-fg">#{tagLabel(state.tag)}</span>
                    </>
                  )}
                  {mine && ' by you'}
                </>
              )}
            </p>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary-fg hover:underline">
                <X size={13} aria-hidden="true" /> Clear filters
              </button>
            )}
          </div>

          <div className="mt-3">
            {feed.error && !feed.items.length ? (
              <FeedError error={feed.error} onRetry={feed.reload} />
            ) : showSkeleton ? (
              <div className="space-y-3" aria-busy="true">
                {Array.from({ length: 4 }, (_, i) => (
                  <PostCardSkeleton key={i} story={section.kind === 'story'} />
                ))}
              </div>
            ) : feed.items.length === 0 ? (
              <EmptyState
                className="card"
                icon={hasFilters ? Search : section.icon}
                title={hasFilters ? 'Nothing matches these filters' : state.section === 'stories' ? 'No Retry Stories yet' : 'No discussions yet'}
                description={
                  hasFilters
                    ? 'Try a different keyword or tag, or clear the filters.'
                    : state.section === 'stories'
                      ? 'Cracked something after a few fails? Your story could stop someone else from quitting.'
                      : 'Ask a doubt or share a placement tip to get the conversation going.'
                }
                action={
                  hasFilters ? (
                    <Button variant="secondary" onClick={clearFilters}>
                      <X size={15} aria-hidden="true" /> Clear filters
                    </Button>
                  ) : (
                    <Button onClick={() => openComposer(section.kind)}>
                      {state.section === 'stories' ? <Flame size={15} aria-hidden="true" /> : <PenSquare size={15} aria-hidden="true" />}
                      {state.section === 'stories' ? 'Share the first story' : 'Start a discussion'}
                    </Button>
                  )
                }
              />
            ) : (
              <ul className={cn('space-y-3 transition-opacity', feed.loading && 'opacity-60')} aria-busy={feed.loading}>
                {feed.items.map((post, index) => (
                  <li key={post.id}>
                    <PostCard
                      post={post}
                      index={index}
                      fresh={post.id === freshId}
                      onChange={feed.updateItem}
                      onTag={(tag) => update({ tag: state.tag === tag ? '' : tag })}
                      activeTag={state.tag}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!showSkeleton && feed.items.length > 0 && (
            <div className="mt-6 flex flex-col items-center gap-2">
              {feed.hasMore && (
                <Button variant="secondary" onClick={feed.loadMore} loading={feed.loadingMore}>
                  Load more
                </Button>
              )}
              {feed.error && <p className="text-sm text-danger-fg">{feed.error}</p>}
              <p className="meta">
                Showing {feed.items.length} of {pluralize(feed.total, section.noun, section.plural)}
              </p>
            </div>
          )}
        </section>

        <aside className="space-y-5" aria-label="Community highlights">
          <WeeklyTop />
          {stats.data?.featuredStory && <FeaturedStory post={stats.data.featuredStory} />}
          <Guidelines />
        </aside>
      </div>

      <NewPostModal
        open={composer.open}
        onClose={() => setComposer((c) => ({ ...c, open: false }))}
        initialKind={composer.kind}
        initialProblem={composer.problem}
        onSaved={onSaved}
      />
    </div>
  );
}
