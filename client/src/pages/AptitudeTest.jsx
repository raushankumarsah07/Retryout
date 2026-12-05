import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  CloudAlert,
  CloudCheck,
  Eraser,
  Flag,
  Hourglass,
  Keyboard,
  ListChecks,
  LoaderCircle,
  RefreshCw,
  Send,
  TimerOff,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { CountdownRing } from '../components/aptitude/CountdownRing.jsx';
import { QuestionCard } from '../components/aptitude/QuestionCard.jsx';
import { TestReport } from '../components/aptitude/TestReport.jsx';
import { TestSetupModal } from '../components/aptitude/TestSetupModal.jsx';
import { showRewards } from '../components/gamification/rewardToasts.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/Chip.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { ProgressBar } from '../components/ui/ProgressRing.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { useNow } from '../hooks/useNow.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { api, getErrorMessage } from '../lib/api.js';
import { cn, formatDate, formatDuration, pluralize } from '../lib/utils.js';

const flagsKey = (id) => `retryout:test-flags:${id}`;
const AUTOSAVE_MS = 1200;

const focusIsTyping = () => {
  const el = document.activeElement;
  return el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);
};

function readFlags(id) {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(flagsKey(id)) || '[]'));
  } catch {
    return new Set();
  }
}

function writeFlags(id, flags) {
  try {
    if (flags) sessionStorage.setItem(flagsKey(id), JSON.stringify([...flags]));
    else sessionStorage.removeItem(flagsKey(id));
  } catch {
    /* storage unavailable */
  }
}

function SaveIndicator({ state }) {
  const map = {
    idle: { icon: CloudCheck, text: 'Autosave on', className: 'text-muted' },
    saving: { icon: LoaderCircle, text: 'Saving…', className: 'text-muted', spin: true },
    saved: { icon: CloudCheck, text: 'Saved', className: 'text-success-fg' },
    error: { icon: CloudAlert, text: 'Offline, retrying', className: 'text-warning-fg' },
  };
  const s = map[state] || map.idle;
  const Icon = s.icon;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[12.5px] font-medium', s.className)} role="status" aria-live="polite">
      <Icon size={15} className={s.spin ? 'animate-spin' : undefined} aria-hidden="true" />
      <span className="hidden sm:inline">{s.text}</span>
    </span>
  );
}

function TestNavigator({ questions, answers, flags, currentIndex, onPick }) {
  return (
    <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-5">
      {questions.map((q, i) => {
        const answered = Boolean(String(answers[q.id] ?? '').trim());
        const flagged = flags.has(q.id);
        const active = i === currentIndex;
        return (
          <li key={q.id}>
            <button
              type="button"
              onClick={() => onPick(i)}
              aria-current={active ? 'step' : undefined}
              aria-label={`Question ${i + 1}, ${answered ? 'answered' : 'not answered'}${flagged ? ', marked for review' : ''}`}
              className={cn(
                'relative grid h-10 w-full place-items-center rounded-xl border font-mono text-[13px] font-semibold transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
                answered ? 'border-primary/60 bg-primary/20 text-fg' : 'border-line bg-surface-2/40 text-muted hover:border-line-strong hover:text-fg',
                active && 'border-primary bg-primary text-white shadow-[0_0_18px_rgba(124,92,255,0.6)]',
              )}
            >
              {i + 1}
              {flagged && (
                <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-warning text-[#1a1200]" aria-hidden="true">
                  <Flag size={9} strokeWidth={3} />
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function TestRunner({ test, offset, onFinished, onReload }) {
  const { questions } = test;
  const [answers, setAnswers] = useState(() => Object.fromEntries((test.answers || []).map((a) => [a.questionId, a.answer])));
  const [index, setIndex] = useState(() => {
    const firstOpen = questions.findIndex((q) => !(test.answers || []).some((a) => a.questionId === q.id));
    return firstOpen === -1 ? 0 : firstOpen;
  });
  const [flags, setFlags] = useState(() => readFlags(test.id));
  const [saveState, setSaveState] = useState('idle');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const timeSpent = useRef(Object.fromEntries((test.answers || []).map((a) => [a.questionId, a.timeTaken || 0])));
  const visit = useRef({ id: null, at: Date.now() });
  const dirty = useRef(false);
  const finished = useRef(false);
  const warned = useRef(false);
  const autoFired = useRef(false);

  const current = questions[index];
  const answeredCount = questions.filter((q) => String(answers[q.id] ?? '').trim()).length;
  const unanswered = questions.length - answeredCount;
  const flaggedCount = questions.filter((q) => flags.has(q.id)).length;
  const isLast = index === questions.length - 1;

  const now = useNow(1000, !submitting);
  const endsAt = new Date(test.endsAt).getTime();
  const remaining = Math.ceil((endsAt - (now + offset)) / 1000);

  // Time spent per question (sent with every save so the report can show it).
  useEffect(() => {
    const qid = current.id;
    visit.current = { id: qid, at: Date.now() };
    return () => {
      timeSpent.current[qid] = (timeSpent.current[qid] || 0) + (Date.now() - visit.current.at) / 1000;
      visit.current = { id: null, at: Date.now() };
    };
  }, [current.id]);

  const buildAnswers = useCallback(() => {
    const v = visit.current;
    const liveSeconds = v.id ? (Date.now() - v.at) / 1000 : 0;
    return questions
      .map((q) => ({
        questionId: q.id,
        answer: String(answersRef.current[q.id] ?? '').trim(),
        timeTaken: Math.round((timeSpent.current[q.id] || 0) + (q.id === v.id ? liveSeconds : 0)),
      }))
      .filter((a) => a.answer);
  }, [questions]);

  const submit = useCallback(
    async ({ auto = false } = {}) => {
      if (finished.current) return;
      finished.current = true;
      setSubmitting(true);
      setConfirmOpen(false);
      try {
        const { data } = await api.post(`/aptitude/tests/${test.id}/submit`, { answers: buildAnswers() });
        writeFlags(test.id, null);
        onFinished(data, { auto });
      } catch (err) {
        finished.current = false;
        setSubmitting(false);
        toast.error(getErrorMessage(err, 'Could not submit. Your answers are saved, so please retry.'));
        if (err.response?.status === 409 || err.response?.status === 404) onReload();
      }
    },
    [test.id, buildAnswers, onFinished, onReload],
  );

  const save = useCallback(async () => {
    if (finished.current || !dirty.current) return;
    dirty.current = false;
    setSaveState('saving');
    try {
      await api.patch(`/aptitude/tests/${test.id}/progress`, { answers: buildAnswers() });
      setSaveState('saved');
    } catch (err) {
      if (err.response?.status === 409) {
        submit({ auto: true });
        return;
      }
      dirty.current = true;
      setSaveState('error');
    }
  }, [test.id, buildAnswers, submit]);

  // Debounced autosave after every change, plus a retry loop while offline.
  useEffect(() => {
    if (!dirty.current) return undefined;
    const t = setTimeout(save, saveState === 'error' ? 5000 : AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [answers, save, saveState]);

  // Save when the tab is hidden, and warn before closing with unsaved answers.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') save();
    };
    const onUnload = (e) => {
      if (dirty.current && !finished.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [save]);

  // Leaving the page mid-test: keep whatever was typed (best effort).
  useEffect(
    () => () => {
      if (dirty.current && !finished.current) {
        api.patch(`/aptitude/tests/${test.id}/progress`, { answers: buildAnswers() }).catch(() => {});
      }
    },
    [test.id, buildAnswers],
  );

  useEffect(() => {
    if (finished.current) return;
    if (remaining <= 0 && !autoFired.current) {
      autoFired.current = true;
      toast("Time's up! Submitting your answers…", { icon: <TimerOff size={16} className="text-danger-fg" /> });
      submit({ auto: true });
    } else if (remaining > 0 && remaining <= 60 && !warned.current && test.durationSec > 120) {
      warned.current = true;
      toast('One minute left. Make your final picks!', { icon: <Hourglass size={16} className="text-warning" /> });
    }
  }, [remaining, submit, test.durationSec]);

  const setAnswer = useCallback(
    (v) => {
      dirty.current = true;
      setAnswers((a) => ({ ...a, [current.id]: v }));
    },
    [current.id],
  );

  const toggleFlag = useCallback(() => {
    setFlags((prev) => {
      const next = new Set(prev);
      if (next.has(current.id)) next.delete(current.id);
      else next.add(current.id);
      writeFlags(test.id, next);
      return next;
    });
  }, [current.id, test.id]);

  const goTo = useCallback((i) => setIndex(Math.max(0, Math.min(questions.length - 1, i))), [questions.length]);
  const goNext = useCallback(() => {
    if (isLast) setConfirmOpen(true);
    else goTo(index + 1);
  }, [isLast, index, goTo]);
  const goPrev = useCallback(() => goTo(index - 1), [index, goTo]);

  const keys = useRef({});
  keys.current = { goNext, goPrev, toggleFlag, confirmOpen, submitting };
  useEffect(() => {
    const onKey = (e) => {
      const k = keys.current;
      if (k.confirmOpen || k.submitting) return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || focusIsTyping()) return;
      const el = document.activeElement;
      const onRadio = el?.getAttribute?.('role') === 'radio';
      const onControl = !onRadio && el && ['BUTTON', 'A', 'SUMMARY'].includes(el.tagName);
      if (e.key === 'Enter' && !onControl) {
        e.preventDefault();
        k.goNext();
      } else if (e.key === 'ArrowRight' && !onRadio) {
        e.preventDefault();
        k.goNext();
      } else if (e.key === 'ArrowLeft' && !onRadio) {
        e.preventDefault();
        k.goPrev();
      } else if (e.key.toLowerCase() === 'm' && !e.shiftKey) {
        e.preventDefault();
        k.toggleFlag();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const flagged = flags.has(current.id);
  const value = answers[current.id] ?? '';
  const topicsLabel = test.topics?.length ? test.topics.join(', ') : 'All topics';

  return (
    <div className="mx-auto w-full max-w-none px-4 pb-10 sm:px-6">
      <div className="glass sticky top-[4.5rem] z-30 mt-4 rounded-2xl px-3 py-2.5 shadow-[var(--ro-shadow)] sm:px-5 sm:py-3">
        <div className="flex items-center gap-3 sm:gap-5">
          <CountdownRing total={test.durationSec} remaining={Math.max(0, remaining)} size={60} stroke={5} paused={submitting} label={`${formatDuration(Math.max(0, remaining))} left in the test`} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-fg">Timed test · {test.size} questions</p>
            <p className="truncate text-[13px] text-muted" title={topicsLabel}>
              {topicsLabel}
            </p>
            <div className="mt-1.5 flex items-center gap-3">
              <ProgressBar value={answeredCount} max={questions.length} height={6} className="max-w-xs" label="Questions answered" />
              <span className="shrink-0 font-mono text-[12.5px] font-semibold">
                {answeredCount}/{questions.length}
              </span>
            </div>
          </div>
          <SaveIndicator state={saveState} />
          <Button onClick={() => setConfirmOpen(true)} disabled={submitting} loading={submitting} className="shrink-0">
            <Send size={16} aria-hidden="true" /> <span className="hidden sm:inline">Submit test</span>
            <span className="sm:hidden">Submit</span>
          </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={current.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
              <QuestionCard
                question={current}
                value={value}
                onChange={setAnswer}
                onSubmit={goNext}
                locked={submitting}
                keyboard={!confirmOpen && !submitting}
                label={`Question ${index + 1} of ${questions.length}`}
                extras={
                  <button
                    type="button"
                    onClick={toggleFlag}
                    aria-pressed={flagged}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
                      flagged ? 'border-warning/50 bg-warning/15 text-warning-fg' : 'border-line text-muted hover:border-line-strong hover:text-fg',
                    )}
                  >
                    <Flag size={13} aria-hidden="true" className={flagged ? 'fill-current' : undefined} />
                    {flagged ? 'Marked for review' : 'Mark for review'}
                  </button>
                }
              />
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" onClick={goPrev} disabled={index === 0 || submitting}>
              <ChevronLeft size={16} aria-hidden="true" /> Previous
            </Button>
            <Button onClick={goNext} disabled={submitting} variant={isLast ? 'primary' : 'secondary'}>
              {isLast ? (
                <>
                  <ListChecks size={16} aria-hidden="true" /> Review and submit
                </>
              ) : (
                <>
                  Next <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </Button>
            {String(value).trim() && (
              <Button variant="ghost" onClick={() => setAnswer('')} disabled={submitting}>
                <Eraser size={15} aria-hidden="true" /> Clear answer
              </Button>
            )}
            <span className="meta ml-auto hidden md:inline">No feedback until you submit. Wrong answers join your Retry Queue.</span>
          </div>
        </div>

        <aside className="space-y-4" aria-label="Test navigator">
          <section className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold">Questions</h2>
              <span className="meta">
                {unanswered ? `${unanswered} left` : 'All answered'}
                {flaggedCount > 0 && ` · ${flaggedCount} marked`}
              </span>
            </div>
            <div className="mt-3">
              <TestNavigator questions={questions} answers={answers} flags={flags} currentIndex={index} onPick={goTo} />
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-muted" aria-label="Legend">
              <li className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[4px] border border-primary/60 bg-primary/20" aria-hidden="true" /> Answered
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[4px] border border-line bg-surface-2/40" aria-hidden="true" /> Not answered
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Flag size={11} className="fill-current text-warning" aria-hidden="true" /> Marked
              </li>
            </ul>
          </section>
          <section className="card hidden p-4 lg:block" aria-label="Keyboard shortcuts">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-muted">
              <Keyboard size={14} aria-hidden="true" /> Shortcuts
            </p>
            <ul className="mt-2 space-y-1.5 text-[12.5px] text-muted">
              <li className="flex items-center justify-between gap-2">
                Pick an option <span><kbd className="kbd">A</kbd>–<kbd className="kbd">D</kbd></span>
              </li>
              <li className="flex items-center justify-between gap-2">
                Next question <kbd className="kbd">Enter</kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                Previous / next <span><kbd className="kbd">←</kbd> <kbd className="kbd">→</kbd></span>
              </li>
              <li className="flex items-center justify-between gap-2">
                Mark for review <kbd className="kbd">M</kbd>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Submit your test?"
        description={`${formatDuration(Math.max(0, remaining))} still on the clock.`}
        size="sm"
      >
        <ul className="space-y-2 text-[14.5px]">
          <li className="flex items-center justify-between rounded-xl border border-line bg-surface-2/50 px-3 py-2">
            <span>Answered</span>
            <span className="font-mono font-semibold text-success-fg">{answeredCount}</span>
          </li>
          <li className={cn('flex items-center justify-between rounded-xl border px-3 py-2', unanswered ? 'border-danger/35 bg-danger/10' : 'border-line bg-surface-2/50')}>
            <span>Not answered</span>
            <span className="font-mono font-semibold">{unanswered}</span>
          </li>
          {flaggedCount > 0 && (
            <li className="flex items-center justify-between rounded-xl border border-warning/35 bg-warning/10 px-3 py-2">
              <span>Marked for review</span>
              <span className="font-mono font-semibold">{flaggedCount}</span>
            </li>
          )}
        </ul>
        <p className="meta mt-3">
          {unanswered
            ? 'Unanswered questions score zero. A guess has a chance, and wrong answers just become retries.'
            : 'Once submitted you will see your score, the right answers and the shortcuts.'}
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirmOpen(false)} data-autofocus={unanswered || flaggedCount ? true : undefined}>
            Keep working
          </Button>
          <Button onClick={() => submit()} loading={submitting} data-autofocus={!unanswered && !flaggedCount ? true : undefined}>
            <Send size={16} aria-hidden="true" /> Submit now
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function ReportView({ report, extra }) {
  const { askBuddy, setBuddyContext } = useUI();
  const [setupOpen, setSetupOpen] = useState(false);
  const focus = useRef(null);

  useEffect(() => {
    setBuddyContext(() => {
      const item = focus.current;
      const base = {
        page: 'aptitude-test',
        kind: 'aptitude',
        testId: report.id,
        title: `Timed test report (${report.score}%)`,
        description: `Score ${report.score}% (${report.correctCount}/${report.size}). Per topic: ${(report.perTopic || [])
          .map((t) => `${t.topic} ${t.correct}/${t.total}`)
          .join(', ')}.`,
      };
      if (!item) return base;
      return {
        ...base,
        questionId: item.id,
        title: `${item.topic} (${item.difficulty})`,
        topic: item.topic,
        difficulty: item.difficulty,
        description: item.question,
        options: item.options,
        answer: item.yourAnswer || '',
        lastResult: item.skipped ? 'skipped' : item.isCorrect ? 'correct' : 'wrong',
        failedAttempts: item.isCorrect ? 0 : 1,
      };
    });
    return () => setBuddyContext(null);
  }, [report, setBuddyContext]);

  const onAskBuddy = (item, i) => {
    focus.current = item;
    if (item.isCorrect) askBuddy(`Explain the fastest way to solve question ${i + 1}.`, 'explain');
    else askBuddy(`Why was my answer to question ${i + 1} wrong? Give me a hint for the method first.`, 'why-failed');
  };

  return (
    <div className="mx-auto w-full max-w-none px-4 py-8 sm:px-6 lg:py-10">
      <header className="mb-6">
        <Link to="/aptitude" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-fg">
          <ArrowLeft size={15} aria-hidden="true" /> Quant Aptitude
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">Timed test report</p>
        <h1 className="mt-2 font-display text-[32px] font-bold leading-tight sm:text-[40px]">
          Your <span className="text-gradient">score report</span>
        </h1>
        <p className="meta mt-1.5">
          {pluralize(report.size, 'question')} · {report.topics?.length ? report.topics.join(', ') : 'All topics'}
          {report.submittedAt && ` · ${formatDate(report.submittedAt)}`}
        </p>
      </header>
      <TestReport report={report} extra={extra} onNewTest={() => setSetupOpen(true)} onAskBuddy={onAskBuddy} />
      <TestSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} defaultTopics={report.topics || []} />
    </div>
  );
}

function LoadingView() {
  return (
    <div className="mx-auto w-full max-w-none px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading test">
      <div className="flex items-center gap-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3 w-72 max-w-full" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    </div>
  );
}

function AptitudeTest({ id }) {
  const { setUser } = useAuth();
  const [state, setState] = useState({ phase: 'loading' });
  const [nonce, setNonce] = useState(0);
  usePageTitle(state.phase === 'report' ? 'Test report' : 'Timed test');

  useEffect(() => {
    const controller = new AbortController();
    setState({ phase: 'loading' });
    api
      .get(`/aptitude/tests/${id}`, { signal: controller.signal })
      .then(({ data }) => {
        const t = data.test;
        if (t.status === 'in_progress') {
          setState({ phase: 'runner', test: t, offset: new Date(t.serverNow).getTime() - Date.now() });
        } else if (t.status === 'abandoned') {
          setState({ phase: 'abandoned', test: t });
        } else {
          if (data.user) setUser(data.user);
          if (data.autoSubmitted) {
            toast('Time ran out while you were away, so we graded your saved answers.', { icon: <TimerOff size={16} className="text-warning" /> });
            if (data.rewards) showRewards(data.rewards);
          }
          setState({ phase: 'report', report: t, extra: { rewards: data.rewards, autoSubmitted: data.autoSubmitted, fresh: Boolean(data.autoSubmitted) } });
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ phase: 'error', status: err.response?.status, message: getErrorMessage(err) });
      });
    return () => controller.abort();
  }, [id, nonce, setUser]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  const onFinished = useCallback(
    (data, { auto }) => {
      if (data.user) setUser(data.user);
      if (data.rewards) showRewards(data.rewards);
      setState({
        phase: 'report',
        report: data.test,
        extra: {
          rewards: data.rewards,
          queued: data.queued,
          comebacks: data.comebacks,
          late: data.late,
          autoSubmitted: auto,
          fresh: !data.alreadySubmitted,
        },
      });
      window.scrollTo({ top: 0 });
    },
    [setUser],
  );

  if (state.phase === 'loading') return <LoadingView />;
  if (state.phase === 'runner') return <TestRunner test={state.test} offset={state.offset} onFinished={onFinished} onReload={reload} />;
  if (state.phase === 'report') return <ReportView report={state.report} extra={state.extra} />;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      {state.phase === 'abandoned' ? (
        <EmptyState
          className="card"
          icon={TimerOff}
          title="This test was replaced"
          description="You started a newer test, so this one was closed without a score."
          action={
            <Button to="/aptitude">
              <ArrowLeft size={15} aria-hidden="true" /> Back to Aptitude
            </Button>
          }
        />
      ) : (
        <EmptyState
          className="card"
          icon={state.status === 404 ? TimerOff : RefreshCw}
          title={state.status === 404 ? 'Test not found' : 'Could not load this test'}
          description={state.status === 404 ? 'This link does not match any of your tests.' : state.message}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {state.status !== 404 && (
                <Button onClick={reload} variant="secondary">
                  <RefreshCw size={15} aria-hidden="true" /> Retry
                </Button>
              )}
              <Button to="/aptitude" variant="ghost">
                Back to Aptitude
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}

export default function AptitudeTestPage() {
  const { id } = useParams();
  return <AptitudeTest key={id} id={id} />;
}
