import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronLeft,
  CircleCheckBig,
  Filter,
  Flame,
  Gauge,
  Keyboard,
  LogIn,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Sparkles,
  Target,
  Timer,
  TimerOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AnswerFeedback } from '../components/aptitude/AnswerFeedback.jsx';
import { CountdownRing } from '../components/aptitude/CountdownRing.jsx';
import { QuestionCard } from '../components/aptitude/QuestionCard.jsx';
import { showRewards } from '../components/gamification/rewardToasts.jsx';
import { STATUS_META } from '../components/practice/StatusIcon.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/Chip.jsx';
import { ProgressBar } from '../components/ui/ProgressRing.jsx';
import { Select } from '../components/ui/Select.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useNow } from '../hooks/useNow.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { api, getErrorMessage } from '../lib/api.js';
import { cn, dueLabel, pluralize } from '../lib/utils.js';

const TIMER_KEY = 'retryout:aptitude-timer';
const EMPTY = Object.freeze({});

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'todo', label: 'To do' },
  { value: 'needs-retry', label: 'Needs retry' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'solved', label: 'Solved' },
];

const DOT_STYLES = {
  solved: 'border-success/50 bg-success/15 text-success-fg',
  'needs-retry': 'border-warning/50 bg-warning/15 text-warning-fg',
  attempted: 'border-primary/50 bg-primary/15 text-primary-fg',
  todo: 'border-line bg-surface-2/40 text-muted hover:text-fg',
};

const focusIsTyping = () => {
  const el = document.activeElement;
  return el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);
};

function readTimerPref() {
  try {
    return localStorage.getItem(TIMER_KEY) !== 'off';
  } catch {
    return true;
  }
}

function QuestionMap({ items, currentId, onPick }) {
  const solved = items.filter((i) => i.status === 'solved').length;
  return (
    <section className="card p-4" aria-labelledby="qmap-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="qmap-heading" className="font-display text-base font-semibold">
          Question map
        </h2>
        <span className="meta font-mono">
          {solved}/{items.length} solved
        </span>
      </div>
      <ProgressBar value={solved} max={items.length || 1} height={5} className="mt-2.5" label="Solved in this set" />
      <ol className="mt-3 grid max-h-[268px] grid-cols-8 gap-1.5 overflow-y-auto p-0.5 sm:grid-cols-12 lg:grid-cols-6">
        {items.map((item, i) => {
          const active = item.id === currentId;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onPick(item.id)}
                aria-current={active ? 'step' : undefined}
                aria-label={`Question ${i + 1}, ${item.topic}, ${STATUS_META[item.status]?.label || 'To do'}`}
                className={cn(
                  'grid h-9 w-full place-items-center rounded-lg border font-mono text-[12px] font-semibold transition-all',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
                  DOT_STYLES[item.status] || DOT_STYLES.todo,
                  active && 'scale-110 border-primary bg-primary text-white shadow-[0_0_16px_rgba(124,92,255,0.6)] hover:text-white',
                )}
              >
                {i + 1}
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-muted" aria-label="Legend">
        {['solved', 'needs-retry', 'attempted', 'todo'].map((s) => (
          <li key={s} className="inline-flex items-center gap-1.5">
            <span className={cn('h-2.5 w-2.5 rounded-[4px] border', DOT_STYLES[s])} aria-hidden="true" />
            {STATUS_META[s].label}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SessionCard({ stats, isAuthed }) {
  const accuracy = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : null;
  const tiles = [
    { label: 'Answered', value: stats.answered, icon: Target, accent: 'text-cyan' },
    { label: 'Accuracy', value: accuracy != null ? `${accuracy}%` : '–', icon: Gauge, accent: 'text-success-fg' },
    { label: 'In a row', value: stats.streak, icon: Flame, accent: 'text-warning' },
    { label: 'XP earned', value: `+${stats.xp}`, icon: Sparkles, accent: 'text-primary-fg' },
  ];
  return (
    <section className="card p-4" aria-labelledby="session-heading">
      <h2 id="session-heading" className="font-display text-base font-semibold">
        This session
      </h2>
      {isAuthed ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {tiles.map(({ label, value, icon: Icon, accent }) => (
            <div key={label} className="rounded-xl border border-line bg-surface-2/50 px-3 py-2">
              <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
                <Icon size={13} className={accent} aria-hidden="true" /> {label}
              </p>
              <motion.p key={String(value)} initial={{ y: -4, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} className="mt-0.5 font-mono text-[17px] font-semibold">
                {value}
              </motion.p>
            </div>
          ))}
        </div>
      ) : (
        <p className="meta mt-2">You can browse every question. Log in to check answers, earn XP and build your Retry Queue.</p>
      )}
      {stats.best >= 3 && <p className="meta mt-2.5">Best run today: {stats.best} correct in a row.</p>}
    </section>
  );
}

function TimerCard({ timerOn, onToggle }) {
  return (
    <section className="card p-4" aria-labelledby="tools-heading">
      <h2 id="tools-heading" className="sr-only">
        Practice settings
      </h2>
      <button
        type="button"
        role="switch"
        aria-checked={timerOn}
        onClick={onToggle}
        className="flex w-full items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
      >
        <span className={cn('grid h-9 w-9 place-items-center rounded-xl', timerOn ? 'bg-primary/15 text-primary-fg' : 'bg-surface-2 text-muted')}>
          {timerOn ? <Timer size={18} aria-hidden="true" /> : <TimerOff size={18} aria-hidden="true" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Target-time ring</span>
          <span className="meta block">{timerOn ? 'Soft timer. It never auto-submits.' : 'Off. Fully untimed practice.'}</span>
        </span>
        <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', timerOn ? 'bg-gradient-brand' : 'bg-line-strong')} aria-hidden="true">
          <motion.span layout className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow', timerOn ? 'right-0.5' : 'left-0.5')} />
        </span>
      </button>
      <div className="mt-4 border-t border-line pt-3">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold text-muted">
          <Keyboard size={14} aria-hidden="true" /> Shortcuts
        </p>
        <ul className="mt-2 space-y-1.5 text-[12.5px] text-muted">
          <li className="flex items-center justify-between gap-2">
            Pick an option <span><kbd className="kbd">A</kbd>–<kbd className="kbd">D</kbd></span>
          </li>
          <li className="flex items-center justify-between gap-2">
            Check, then next <kbd className="kbd">Enter</kbd>
          </li>
          <li className="flex items-center justify-between gap-2">
            Previous / next <span><kbd className="kbd">←</kbd> <kbd className="kbd">→</kbd></span>
          </li>
        </ul>
      </div>
    </section>
  );
}

function PracticeSkeleton() {
  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]" aria-hidden="true">
      <div className="space-y-4">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-12 w-72 rounded-xl" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    </div>
  );
}

export default function AptitudePractice() {
  usePageTitle('Aptitude practice');
  const { user, isAuthed, setUser } = useAuth();
  const { aptitudeTopics = [], difficulties = ['Easy', 'Medium', 'Hard'] } = useMeta();
  const { askBuddy, setBuddyContext } = useUI();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const topic = params.get('topic') || '';
  const difficulty = params.get('difficulty') || '';
  const status = isAuthed ? params.get('status') || '' : '';
  const q = params.get('q') || '';

  const listParams = useMemo(
    () => ({ topic: topic || undefined, difficulty: difficulty || undefined, status: status || undefined, limit: 100 }),
    [topic, difficulty, status],
  );
  const { data, loading, error, reload, setData } = useApi('/aptitude/questions', { params: listParams, deps: [user?.id || null] });

  const [pinned, setPinned] = useState(null);
  const [session, setSession] = useState({});
  const [checking, setChecking] = useState(false);
  const [timing, setTiming] = useState({ id: null, at: 0 });
  const [timerOn, setTimerOn] = useState(readTimerPref);
  const [stats, setStats] = useState({ answered: 0, correct: 0, streak: 0, best: 0, xp: 0 });

  const items = useMemo(() => {
    const list = data?.items || [];
    if (pinned && !list.some((i) => i.id === pinned.id)) return [pinned, ...list];
    return list;
  }, [data, pinned]);

  const waitingForPinned = Boolean(q && data && !items.some((i) => i.id === q));
  const index = Math.max(
    0,
    items.findIndex((i) => i.id === q),
  );
  const current = waitingForPinned ? null : items[index] || null;
  const entry = (current && session[current.id]) || EMPTY;
  const result = entry.result || null;

  // A deep link (e.g. from the Retry Queue) to a question outside the current filters.
  useEffect(() => {
    if (!waitingForPinned) return undefined;
    let cancelled = false;
    api
      .get(`/aptitude/questions/${q}`)
      .then(({ data: body }) => {
        if (!cancelled) setPinned(body.question);
      })
      .catch(() => {
        if (cancelled) return;
        toast.error('That question could not be found.');
        setParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.delete('q');
            return next;
          },
          { replace: true },
        );
      });
    return () => {
      cancelled = true;
    };
  }, [waitingForPinned, q, setParams]);

  // Restart the target-time clock whenever a new question appears.
  useEffect(() => {
    if (current?.id) setTiming((t) => (t.id === current.id ? t : { id: current.id, at: Date.now() }));
  }, [current?.id]);

  const ticking = Boolean(current && timerOn && !result);
  const now = useNow(1000, ticking);
  const startedAt = timing.id === current?.id ? timing.at : now;
  const elapsed = result ? entry.timeTaken || 0 : Math.max(0, Math.round((now - startedAt) / 1000));

  const update = useCallback((id, patch) => setSession((s) => ({ ...s, [id]: { ...s[id], ...patch } })), []);
  const currentId = current?.id;
  const handleChange = useCallback((v) => currentId && update(currentId, { value: v }), [currentId, update]);

  const goTo = useCallback(
    (id) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('q', id);
          return next;
        },
        { replace: true },
      );
      if (window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setParams],
  );

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('q');
    setPinned(null);
    setParams(next);
  };
  const clearFilters = () => {
    setPinned(null);
    setParams(new URLSearchParams());
  };

  const goPrev = () => index > 0 && goTo(items[index - 1].id);
  const goNext = () => {
    if (!items.length) return;
    if (index < items.length - 1) {
      goTo(items[index + 1].id);
      return;
    }
    const open = items.find((i) => i.id !== current?.id && i.status !== 'solved');
    if (open) {
      toast('End of the set. Looping back to the ones you have not cracked yet.', { icon: <RotateCcw size={16} className="text-primary-fg" /> });
      goTo(open.id);
    } else {
      toast.success('You cleared this whole set. Try another topic or a timed test!');
    }
  };

  const loginHref = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;
  const value = entry.value ?? '';
  const canCheck = Boolean(isAuthed && current && !result && !checking && String(value).trim());

  const check = async () => {
    if (!canCheck) return;
    const id = current.id;
    const timeTaken = Math.max(0, Math.round((Date.now() - (timing.id === id ? timing.at : Date.now())) / 1000));
    setChecking(true);
    try {
      const { data: payload } = await api.post(`/aptitude/questions/${id}/answer`, { answer: String(value).trim(), timeTaken });
      if (payload.user) setUser(payload.user);
      if (payload.rewards) showRewards(payload.rewards);
      update(id, { result: payload, timeTaken });
      const patch = (it) => (it.id === id ? { ...it, status: payload.status, myAttempts: payload.attemptNumber, retry: payload.retry } : it);
      setData((d) => (d ? { ...d, items: d.items.map(patch) } : d));
      setPinned((p) => (p ? patch(p) : p));
      setStats((s) => {
        const streak = payload.isCorrect ? s.streak + 1 : 0;
        return {
          answered: s.answered + 1,
          correct: s.correct + (payload.isCorrect ? 1 : 0),
          streak,
          best: Math.max(s.best, streak),
          xp: s.xp + (payload.rewards?.xpGained || 0),
        };
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  const retry = () => {
    if (!current) return;
    update(current.id, { result: null, value: '' });
    setTiming({ id: current.id, at: Date.now() });
  };

  const showSteps = async () => {
    if (!current) return;
    const id = current.id;
    update(id, { stepsLoading: true });
    try {
      const { data: body } = await api.get(`/aptitude/questions/${id}/solution`);
      update(id, { solution: body.solution, stepsLoading: false });
    } catch (err) {
      update(id, { stepsLoading: false });
      toast.error(getErrorMessage(err));
    }
  };

  // Retry Buddy reads the live question, answer and miss count.
  const live = useRef({});
  live.current = { current, entry };
  useEffect(() => {
    if (!current?.id) return undefined;
    setBuddyContext(() => {
      const { current: cq, entry: e } = live.current;
      if (!cq) return null;
      return {
        page: 'aptitude',
        kind: 'aptitude',
        questionId: cq.id,
        title: `${cq.topic} (${cq.difficulty})`,
        topic: cq.topic,
        difficulty: cq.difficulty,
        description: cq.question,
        options: cq.options,
        answer: e.result?.yourAnswer ?? e.value ?? '',
        lastResult: e.result ? (e.result.isCorrect ? 'correct' : 'wrong') : null,
        attempts: cq.myAttempts || 0,
        failedAttempts: cq.retry?.failCount || (e.result && !e.result.isCorrect ? 1 : 0),
      };
    });
    return () => setBuddyContext(null);
  }, [current?.id, setBuddyContext]);

  // Enter checks (or moves on after feedback); arrows move between questions.
  const keys = useRef({});
  keys.current = { check, goNext, goPrev, result, canCheck };
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || focusIsTyping()) return;
      const el = document.activeElement;
      const onRadio = el?.getAttribute?.('role') === 'radio';
      const onControl = !onRadio && el && ['BUTTON', 'A', 'SUMMARY'].includes(el.tagName);
      if (e.key === 'Enter') {
        if (onControl) return;
        const k = keys.current;
        if (k.result) {
          e.preventDefault();
          k.goNext();
        } else if (k.canCheck) {
          e.preventDefault();
          k.check();
        }
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !onRadio) {
        e.preventDefault();
        if (e.key === 'ArrowRight') keys.current.goNext();
        else keys.current.goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleTimer = () => {
    setTimerOn((on) => {
      try {
        localStorage.setItem(TIMER_KEY, on ? 'off' : 'on');
      } catch {
        /* private mode */
      }
      return !on;
    });
  };

  const topicOptions = [{ value: '', label: 'All topics' }, ...aptitudeTopics.map((t) => ({ value: t, label: t }))];
  const difficultyOptions = [{ value: '', label: 'All levels' }, ...difficulties.map((d) => ({ value: d, label: d }))];
  const filtered = Boolean(topic || difficulty || status);
  const nextLabel = index < items.length - 1 ? 'Next question' : 'Next unsolved';
  const attemptNo = result ? result.attemptNumber : (current?.myAttempts || 0) + 1;
  const cardResult = result
    ? { ...result, correctAnswer: result.solution?.correctAnswer ?? entry.solution?.correctAnswer ?? null }
    : null;

  return (
    <div className="mx-auto w-full max-w-none px-4 py-8 sm:px-6 lg:py-10">
      <header>
        <Link to="/aptitude" className="inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-muted transition-colors hover:text-fg">
          <ArrowLeft size={15} aria-hidden="true" /> Quant Aptitude
        </Link>
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">Practice mode · untimed</p>
            <h1 className="mt-2 font-display text-[32px] font-bold leading-tight sm:text-[40px]">
              Answer. Learn. <span className="text-gradient">Retry.</span>
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter questions">
            <Select label="Topic" icon={Filter} value={topic} onChange={(v) => setFilter('topic', v)} options={topicOptions} className="w-full sm:w-52" />
            <Select label="Difficulty" value={difficulty} onChange={(v) => setFilter('difficulty', v)} options={difficultyOptions} className="w-[calc(50%-4px)] sm:w-36" />
            {isAuthed && (
              <Select label="Status" value={status} onChange={(v) => setFilter('status', v)} options={STATUS_OPTIONS} className="w-[calc(50%-4px)] sm:w-40" />
            )}
            {filtered && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X size={14} aria-hidden="true" /> Clear
              </Button>
            )}
          </div>
        </div>
      </header>

      {loading && !data ? (
        <PracticeSkeleton />
      ) : error && !data ? (
        <EmptyState
          className="card mt-6"
          icon={RefreshCw}
          title="Could not load questions"
          description={error}
          action={
            <Button onClick={reload} variant="secondary">
              <RefreshCw size={15} aria-hidden="true" /> Retry
            </Button>
          }
        />
      ) : data && items.length === 0 ? (
        <EmptyState
          className="card mt-6"
          icon={status === 'needs-retry' ? CircleCheckBig : Filter}
          title={status === 'needs-retry' ? 'Your Retry Queue is clear' : 'No questions match these filters'}
          description={
            status === 'needs-retry'
              ? 'Every question you missed has been cracked. Wrong answers will show up here for spaced review.'
              : 'Try another topic or difficulty.'
          }
          action={
            <Button onClick={clearFilters} variant="secondary">
              Show all questions
            </Button>
          }
        />
      ) : data ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="text-muted">
                Question <span className="font-mono font-semibold text-fg">{current ? index + 1 : '…'}</span> of{' '}
                <span className="font-mono">{items.length}</span>
                {filtered && <span> · filtered</span>}
              </p>
              {current?.retry && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                    current.retry.due ? 'border-warning/40 bg-warning/10 text-warning-fg' : 'border-primary/35 bg-primary/10 text-primary-fg',
                  )}
                >
                  <CalendarClock size={13} aria-hidden="true" /> In your Retry Queue · {dueLabel(current.retry.nextRetryDate)}
                </span>
              )}
            </div>

            {!current ? (
              <Skeleton className="h-80 rounded-2xl" />
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="space-y-4"
                >
                  <QuestionCard
                    question={current}
                    value={value}
                    onChange={handleChange}
                    onSubmit={check}
                    locked={Boolean(result) || checking}
                    result={cardResult}
                    label={`Question ${index + 1}`}
                    extras={
                      <>
                        {isAuthed && (
                          <span className="rounded-full border border-line bg-surface-2/60 px-2.5 py-0.5 font-mono text-xs font-semibold text-muted">
                            Attempt #{attemptNo}
                          </span>
                        )}
                        {timerOn && <CountdownRing total={current.timeLimit} remaining={current.timeLimit - elapsed} soft size={52} stroke={5} paused={Boolean(result)} />}
                      </>
                    }
                  />

                  {!result && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {isAuthed ? (
                        <Button onClick={check} disabled={!canCheck} loading={checking} size="lg">
                          <Check size={18} aria-hidden="true" /> Check answer
                        </Button>
                      ) : (
                        <Button to={loginHref} size="lg">
                          <LogIn size={18} aria-hidden="true" /> Log in to answer
                        </Button>
                      )}
                      <Button variant="ghost" onClick={goPrev} disabled={index === 0} aria-label="Previous question">
                        <ChevronLeft size={16} aria-hidden="true" /> Prev
                      </Button>
                      <Button variant="ghost" onClick={goNext}>
                        Skip <SkipForward size={15} aria-hidden="true" />
                      </Button>
                      {isAuthed && (
                        <span className="meta hidden sm:inline sm:ml-auto">
                          {String(value).trim() ? (
                            <>
                              Press <kbd className="kbd">Enter</kbd> to check
                            </>
                          ) : current.type === 'mcq' ? (
                            'Pick an option to continue'
                          ) : (
                            'Type your answer to continue'
                          )}
                        </span>
                      )}
                    </div>
                  )}

                  <AnswerFeedback
                    result={result}
                    solution={entry.solution}
                    nextLabel={nextLabel}
                    onNext={goNext}
                    onRetry={retry}
                    onShowSteps={showSteps}
                    stepsLoading={Boolean(entry.stepsLoading)}
                    onWhyFail={() => askBuddy('Why did I fail?', 'why-failed')}
                  />

                  {result && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Button variant="ghost" size="sm" onClick={goPrev} disabled={index === 0}>
                        <ChevronLeft size={15} aria-hidden="true" /> Previous
                      </Button>
                      <span className="meta">
                        Took {pluralize(entry.timeTaken || 0, 'second')}
                        {current.timeLimit ? ` · target ${current.timeLimit}s` : ''}
                      </span>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          <aside className="space-y-4" aria-label="Practice tools">
            <QuestionMap items={items} currentId={current?.id} onPick={goTo} />
            <SessionCard stats={stats} isAuthed={isAuthed} />
            <TimerCard timerOn={timerOn} onToggle={toggleTimer} />
          </aside>
        </div>
      ) : null}
    </div>
  );
}
