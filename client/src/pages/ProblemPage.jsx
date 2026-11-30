import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpenCheck,
  Cloud,
  CloudOff,
  FileText,
  HardDrive,
  History,
  Lightbulb,
  Loader2,
  LogIn,
  MessagesSquare,
  Play,
  RotateCcw,
  SearchX,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CommunitySolutions } from '../components/community/CommunitySolutions.jsx';
import { ProblemDiscussion } from '../components/community/ProblemDiscussion.jsx';
import { CodeEditor } from '../components/coding/CodeEditor.jsx';
import { ConsolePanel } from '../components/coding/ConsolePanel.jsx';
import { DescriptionTab } from '../components/coding/DescriptionTab.jsx';
import { HintsTab } from '../components/coding/HintsTab.jsx';
import { ProblemHeader } from '../components/coding/ProblemHeader.jsx';
import { SolutionsTab } from '../components/coding/SolutionsTab.jsx';
import { Splitter } from '../components/coding/Splitter.jsx';
import { SubmissionsTab } from '../components/coding/SubmissionsTab.jsx';
import { showRewards } from '../components/gamification/rewardToasts.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/Chip.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Select } from '../components/ui/Select.jsx';
import { Skeleton, SkeletonText } from '../components/ui/Skeleton.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { api, API_BASE, getErrorMessage } from '../lib/api.js';
import { cn, isMac, prefersReducedMotion } from '../lib/utils.js';

const LEFT_TABS = [
  { id: 'description', label: 'Description', icon: FileText },
  { id: 'hints', label: 'Hints', icon: Lightbulb },
  { id: 'solutions', label: 'Solutions', icon: BookOpenCheck },
  { id: 'discussion', label: 'Discussion', icon: MessagesSquare },
  { id: 'submissions', label: 'Submissions', icon: History },
];
const EXT = { cpp: 'cpp', java: 'java', python: 'py', javascript: 'js' };
const LANG_KEY = 'ro:lang';
const LAYOUT_KEY = 'ro:layout';
const FAIL_STATUSES = new Set(['failed', 'error', 'timeout']);

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const draftKey = (slug, lang) => `ro:code:${slug}:${lang}`;

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage full or disabled */
  }
}
/** Local drafts are stored as { c: code, s: synced-to-server }. Unsynced edits win over the server copy. */
function readLocalDraft(slug, lang) {
  const raw = readStorage(draftKey(slug, lang));
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.c === 'string') return parsed;
  } catch {
    /* legacy plain string */
  }
  return { c: raw, s: 0 };
}
function readLayout() {
  try {
    return { left: 44, console: 260, collapsed: false, ...JSON.parse(readStorage(LAYOUT_KEY) || '{}') };
  } catch {
    return { left: 44, console: 260, collapsed: false };
  }
}

function SaveIndicator({ state, isAuthed }) {
  const map = {
    saving: { icon: Loader2, text: 'Saving…', cls: 'text-muted', spin: true },
    saved: { icon: Cloud, text: 'Saved', cls: 'text-muted' },
    local: { icon: HardDrive, text: 'Saved on this device', cls: 'text-muted' },
    offline: { icon: CloudOff, text: 'Saved locally (sync failed)', cls: 'text-warning-fg' },
  };
  const item = map[state] || (isAuthed ? { icon: Cloud, text: 'Auto-save on', cls: 'text-muted' } : map.local);
  const Icon = item.icon;
  return (
    <span className={cn('hidden items-center gap-1.5 text-[12.5px] sm:inline-flex', item.cls)} role="status" aria-live="polite">
      <Icon size={14} className={item.spin ? 'animate-spin' : ''} aria-hidden="true" />
      {item.text}
    </span>
  );
}

function ProblemSkeleton({ desktop }) {
  return (
    <div className={cn('grid gap-2 p-2', desktop ? 'h-[calc(100dvh-4rem)] grid-cols-[44%_1fr]' : 'grid-cols-1')}>
      <div className="card space-y-4 p-5">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-6 w-1/3" />
        <SkeletonText lines={7} />
        <Skeleton className="h-28 w-full" />
      </div>
      <div className="card space-y-3 p-5">
        <Skeleton className="h-9 w-1/2" />
        {[70, 45, 80, 52, 36, 64, 48, 58].map((w, i) => (
          <Skeleton key={i} className="h-3.5" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

export default function ProblemPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, status: authStatus, isAuthed, setUser } = useAuth();
  const { languages } = useMeta();
  const { askBuddy, setBuddyContext, setBuddyOpen } = useUI();
  const desktop = useMediaQuery('(min-width: 1024px)');

  const { data, error, loading } = useApi(authStatus === 'loading' ? null : `/problems/${slug}`, {
    deps: [slug, user?.id || null],
  });

  const [problem, setProblem] = useState(null);
  const [progress, setProgress] = useState(null);
  const [searchParams] = useSearchParams();
  const requestedTab = LEFT_TABS.some((tab) => tab.id === searchParams.get('tab')) ? searchParams.get('tab') : null;
  const [leftTab, setLeftTab] = useState(requestedTab || 'description');
  useEffect(() => {
    if (requestedTab) setLeftTab(requestedTab);
  }, [requestedTab, slug]);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [saveState, setSaveState] = useState('idle');
  const [judge, setJudge] = useState({ phase: 'idle' });
  const [selected, setSelected] = useState(null);
  const [consoleTab, setConsoleTab] = useState('testcase');
  const [caseIndex, setCaseIndex] = useState(0);
  const [customInput, setCustomInput] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [layout, setLayout] = useState(readLayout);
  const [resetOpen, setResetOpen] = useState(false);
  const [submissionsKey, setSubmissionsKey] = useState(0);

  usePageTitle(problem ? problem.title : 'Problem');

  const splitRef = useRef(null);
  const rightRef = useRef(null);
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const consoleRef = useRef(null);
  const codesRef = useRef({});
  const draftsRef = useRef({});
  const pendingRef = useRef(null);
  const saveTimerRef = useRef(null);
  const revealTimerRef = useRef(null);
  const lastSubmissionRef = useRef(null);
  const lastModeRef = useRef('run');
  const live = useRef({});
  live.current = { slug, language, code, progress, problem, isAuthed, judge, customInput, useCustom };

  // ---------- load ----------
  useEffect(() => {
    const p = data?.problem;
    if (!p) return;
    const available = Object.keys(p.starterCode || {});
    const preferred = [data.lastLanguage, readStorage(LANG_KEY), 'python'].find((l) => l && p.starterCode?.[l]) || available[0];
    draftsRef.current = data.drafts || {};
    codesRef.current = {};
    const initial = initialCode(p, preferred);
    codesRef.current[preferred] = initial;
    setProblem(p);
    setProgress(data.progress || null);
    setLanguage(preferred);
    setCode(initial);
    setSaveState('idle');
    setJudge({ phase: 'idle' });
    setSelected(null);
    setCaseIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function initialCode(p, lang) {
    const local = readLocalDraft(p.slug, lang);
    if (local && !local.s) return local.c;
    const server = draftsRef.current[lang];
    if (typeof server === 'string') return server;
    if (local) return local.c;
    return p.starterCode?.[lang] || '';
  }

  // ---------- autosave ----------
  const persist = useCallback(async (entry, { keepalive = false } = {}) => {
    const key = draftKey(entry.slug, entry.language);
    writeStorage(key, JSON.stringify({ c: entry.code, s: 0 }));
    if (!live.current.isAuthed) {
      setSaveState('local');
      return;
    }
    const body = JSON.stringify({ language: entry.language, code: entry.code });
    if (keepalive) {
      fetch(`${API_BASE}/problems/${encodeURIComponent(entry.slug)}/draft`, {
        method: 'PUT',
        keepalive: true,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body,
      }).catch(() => {});
      return;
    }
    try {
      await api.put(`/problems/${encodeURIComponent(entry.slug)}/draft`, { language: entry.language, code: entry.code });
      const current = readLocalDraft(entry.slug, entry.language);
      if (current && current.c === entry.code) writeStorage(key, JSON.stringify({ c: entry.code, s: 1 }));
      if (!pendingRef.current) setSaveState('saved');
    } catch {
      setSaveState('offline');
    }
  }, []);

  const flushSave = useCallback(
    (opts) => {
      clearTimeout(saveTimerRef.current);
      const entry = pendingRef.current;
      pendingRef.current = null;
      if (entry) persist(entry, opts);
    },
    [persist],
  );

  const scheduleSave = useCallback(
    (lang, value) => {
      pendingRef.current = { slug: live.current.slug, language: lang, code: value };
      setSaveState('saving');
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => flushSave(), 1000);
    },
    [flushSave],
  );

  useEffect(() => {
    const onHide = () => flushSave({ keepalive: true });
    const onVisibility = () => document.visibilityState === 'hidden' && onHide();
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVisibility);
      flushSave();
      clearInterval(revealTimerRef.current);
    };
  }, [flushSave]);

  const handleCodeChange = useCallback(
    (value) => {
      const lang = live.current.language;
      codesRef.current[lang] = value;
      setCode(value);
      scheduleSave(lang, value);
    },
    [scheduleSave],
  );

  const changeLanguage = (next) => {
    if (!problem || next === language) return;
    flushSave();
    codesRef.current[language] = code;
    const nextCode = codesRef.current[next] ?? initialCode(problem, next);
    codesRef.current[next] = nextCode;
    setLanguage(next);
    setCode(nextCode);
    writeStorage(LANG_KEY, next);
  };

  const loadCode = (lang, value) => {
    if (!problem?.starterCode?.[lang]) return;
    flushSave();
    codesRef.current[language] = code;
    codesRef.current[lang] = value;
    setLanguage(lang);
    setCode(value);
    writeStorage(LANG_KEY, lang);
    scheduleSave(lang, value);
    toast.success('Loaded into the editor. Your previous code is one Ctrl+Z away.');
    if (!desktop) editorRef.current?.getDomNode?.()?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const resetToStarter = () => {
    const starter = problem.starterCode?.[language] || '';
    codesRef.current[language] = starter;
    setCode(starter);
    scheduleSave(language, starter);
    setResetOpen(false);
    toast('Fresh start. The starter code is back (Ctrl+Z undoes it).', { icon: '🔄' });
  };

  // ---------- layout ----------
  const updateLayout = (patch) =>
    setLayout((prev) => {
      const next = { ...prev, ...patch };
      writeStorage(LAYOUT_KEY, JSON.stringify(next));
      return next;
    });

  const openConsole = (tab) => {
    setConsoleTab(tab);
    if (layout.collapsed) updateLayout({ collapsed: false });
  };

  // ---------- judging ----------
  const requireLogin = () => {
    toast('Log in to run code and track your attempts. It takes 20 seconds.', { icon: '🔐' });
    navigate(`/login?next=${encodeURIComponent(`/problems/${slug}`)}`);
  };

  const finishJudge = useCallback(
    (mode, payload) => {
      clearInterval(revealTimerRef.current);
      const tests = payload.result?.tests || [];
      setJudge({ phase: 'done', mode, payload, revealed: tests.length, pendingCount: tests.length });
      const failIndex = tests.findIndex((t) => FAIL_STATUSES.has(t.status));
      setSelected(tests.length ? (failIndex >= 0 ? failIndex : 0) : null);

      if (mode !== 'submit' || payload.counted === false) return;
      if (payload.progress) setProgress(payload.progress);
      if (payload.user) setUser(payload.user);
      if (payload.rewards) showRewards(payload.rewards);
      if (payload.submission?.id) lastSubmissionRef.current = payload.submission.id;
      setSubmissionsKey((k) => k + 1);

      const p = live.current.problem;
      const unlockNow = payload.progress && (payload.progress.solved || payload.progress.attempts >= (p?.unlockAfterAttempts || 3));
      if (p && !p.solutionUnlocked && unlockNow) {
        api
          .get(`/problems/${encodeURIComponent(p.slug)}`)
          .then(({ data: fresh }) =>
            setProblem((cur) =>
              cur && cur.slug === fresh.problem.slug
                ? {
                    ...cur,
                    solutionUnlocked: fresh.problem.solutionUnlocked,
                    solution: fresh.problem.solution,
                    solutionCode: fresh.problem.solutionCode,
                  }
                : cur,
            ),
          )
          .catch(() => {});
      }
    },
    [setUser],
  );

  const startReveal = useCallback(
    (mode, payload) => {
      const tests = payload.result?.tests || [];
      const verdict = payload.result?.verdict;
      if (prefersReducedMotion() || !tests.length || verdict === 'Compilation Error' || verdict === 'Internal Error') {
        finishJudge(mode, payload);
        return;
      }
      const step = clamp(2000 / tests.length, 70, 240);
      let shown = 0;
      setJudge({ phase: 'revealing', mode, payload, revealed: 0, pendingCount: tests.length });
      clearInterval(revealTimerRef.current);
      revealTimerRef.current = setInterval(() => {
        shown += 1;
        if (shown >= tests.length) finishJudge(mode, payload);
        else setJudge((j) => (j.phase === 'revealing' ? { ...j, revealed: shown } : j));
      }, step);
    },
    [finishJudge],
  );

  const judgeError = (mode, err) => {
    const status = err?.response?.status;
    const title =
      status === 429
        ? 'Easy there, speedster'
        : status === 400
          ? 'Check your input'
          : status === 401
            ? 'Your session expired'
            : 'Could not reach the judge';
    setJudge({ phase: 'error', mode, title, message: getErrorMessage(err) });
    if (status === 401) requireLogin();
  };

  const busy = judge.phase === 'judging' || judge.phase === 'revealing';

  const run = async () => {
    const s = live.current;
    if (!s.problem) return;
    if (!s.isAuthed) return requireLogin();
    if (s.judge.phase === 'judging' || s.judge.phase === 'revealing') return;
    lastModeRef.current = 'run';
    flushSave();
    const includeCustom = s.useCustom && s.customInput.trim().length > 0;
    openConsole('result');
    setSelected(null);
    setJudge({ phase: 'judging', mode: 'run', pendingCount: (s.problem.sampleTests?.length || 0) + (includeCustom ? 1 : 0) });
    try {
      const { data: body } = await api.post('/submissions/run', {
        slug: s.slug,
        language: s.language,
        code: s.code,
        ...(includeCustom ? { customInput: s.customInput } : {}),
      });
      startReveal('run', body);
    } catch (err) {
      judgeError('run', err);
    }
  };

  const submit = async () => {
    const s = live.current;
    if (!s.problem) return;
    if (!s.isAuthed) return requireLogin();
    if (s.judge.phase === 'judging' || s.judge.phase === 'revealing') return;
    lastModeRef.current = 'submit';
    flushSave();
    openConsole('result');
    setSelected(null);
    setJudge({ phase: 'judging', mode: 'submit', pendingCount: s.problem.totalTestCount || 1 });
    try {
      const { data: body } = await api.post('/submissions/submit', { slug: s.slug, language: s.language, code: s.code });
      if (body.counted === false) finishJudge('submit', body);
      else startReveal('submit', body);
    } catch (err) {
      judgeError('submit', err);
    }
  };

  const runRef = useRef(run);
  const submitRef = useRef(submit);
  runRef.current = run;
  submitRef.current = submit;
  const stableRun = useCallback(() => runRef.current(), []);
  const stableSubmit = useCallback(() => submitRef.current(), []);

  // Ctrl/Cmd+Enter outside the editor (the editor registers its own commands).
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || !(e.metaKey || e.ctrlKey) || e.key !== 'Enter') return;
      if (e.target?.closest?.('.monaco-editor')) return;
      e.preventDefault();
      if (e.shiftKey) submitRef.current();
      else runRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---------- verdict actions ----------
  const focusEditor = () => {
    const ed = editorRef.current;
    if (!ed) return;
    if (!desktop) ed.getDomNode?.()?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    ed.focus();
  };

  const handleRetry = () => {
    const tests = judge.payload?.result?.tests || [];
    const failing = tests.find((t) => FAIL_STATUSES.has(t.status));
    if (failing && !failing.isHidden && failing.input) {
      setCustomInput(failing.input);
      setUseCustom(true);
      setCaseIndex('custom');
      toast('The failing test is loaded as custom input. Use Run to debug it for free.', { icon: '🧪', duration: 4500 });
    } else if (failing?.isHidden) {
      toast('That one was a hidden test. Think edge cases: empty, single item, duplicates, negatives, max size.', {
        icon: '🕵️',
        duration: 5000,
      });
    }
    openConsole('testcase');
    focusEditor();
  };

  const handleWhyFail = () => askBuddy('Why did I fail?', 'why-failed');

  const verdictHandlers = {
    onRetry: handleRetry,
    onWhyFail: handleWhyFail,
    onSubmitAgain: stableSubmit,
    nextProblem: problem?.next || null,
    onNext: () => navigate(problem?.next ? `/problems/${problem.next.slug}` : '/practice'),
    onShareStory: () => navigate(`/community?tab=stories&compose=1&problem=${encodeURIComponent(slug)}`),
    onViewSolution: () => {
      setLeftTab('solutions');
      if (!desktop) window.scrollTo({ top: 0, behavior: 'smooth' });
    },
  };

  // ---------- Retry Buddy context ----------
  useEffect(() => {
    if (!problem) return undefined;
    setBuddyContext(() => {
      const s = live.current;
      return {
        page: 'problem',
        kind: 'dsa',
        slug: problem.slug,
        title: problem.title,
        difficulty: problem.difficulty,
        description: problem.description,
        language: s.language,
        code: s.code,
        attempts: s.progress?.attempts || 0,
        failedAttempts: s.progress?.failedAttempts || 0,
        lastVerdict: s.progress?.lastVerdict || null,
        lastSubmissionId: lastSubmissionRef.current,
      };
    });
    return () => setBuddyContext(null);
  }, [problem, setBuddyContext]);

  // Free Monaco models from this problem when leaving the page.
  useEffect(
    () => () => {
      const ed = editorRef.current;
      const monaco = monacoRef.current;
      if (!monaco) return;
      const current = ed?.getModel?.();
      monaco.editor
        .getModels()
        .filter((m) => m !== current && m.uri.path.startsWith(`/retryout/${slug}/`))
        .forEach((m) => m.dispose());
    },
    [slug],
  );

  const languageOptions = useMemo(
    () => languages.filter((l) => problem?.starterCode?.[l.id]).map((l) => ({ value: l.id, label: l.label })),
    [languages, problem],
  );
  const community = problem?.community;
  const leftTabs = useMemo(
    () =>
      LEFT_TABS.map((tab) => {
        if (tab.id === 'solutions' && community?.solutions) return { ...tab, count: community.solutions };
        if (tab.id === 'discussion' && community?.discussions) return { ...tab, count: community.discussions };
        return tab;
      }),
    [community],
  );
  const bumpCommunity = useCallback(
    (field, delta) =>
      setProblem((cur) =>
        cur ? { ...cur, community: { ...cur.community, [field]: Math.max(0, (cur.community?.[field] || 0) + delta) } } : cur,
      ),
    [],
  );
  const monacoLanguage = languages.find((l) => l.id === language)?.monaco || language;
  const attempt = (progress?.attempts || 0) + 1;

  // ---------- render ----------
  if (error && !problem) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24">
        <EmptyState
          icon={SearchX}
          title="We could not open this problem"
          description={error}
          action={
            <Button to="/practice" size="sm">
              Browse problems
            </Button>
          }
        />
      </div>
    );
  }

  if (!problem || problem.slug !== slug || (loading && !problem)) return <ProblemSkeleton desktop={desktop} />;

  const leftContent = (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={leftTab}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.16 }}
      >
        {leftTab === 'description' && <DescriptionTab problem={problem} />}
        {leftTab === 'hints' && (
          <HintsTab slug={problem.slug} hints={problem.hints} onAskBuddy={() => askBuddy('Give me a hint', 'hint')} />
        )}
        {leftTab === 'solutions' && (
          <SolutionsTab problem={problem} progress={progress} isAuthed={isAuthed} onGoToEditor={focusEditor}>
            <CommunitySolutions
              key={String(Boolean(problem.solutionUnlocked))}
              problem={problem}
              progress={progress}
              code={code}
              language={language}
              onCountDelta={(d) => bumpCommunity('solutions', d)}
            />
          </SolutionsTab>
        )}
        {leftTab === 'discussion' && <ProblemDiscussion problem={problem} onCountDelta={(d) => bumpCommunity('discussions', d)} />}
        {leftTab === 'submissions' && (
          <SubmissionsTab slug={problem.slug} isAuthed={isAuthed} refreshKey={submissionsKey} onLoadCode={loadCode} />
        )}
      </motion.div>
    </AnimatePresence>
  );

  const toolbar = (
    <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line px-2">
      <div className="flex min-w-0 items-center gap-2">
        <Select
          label="Language"
          value={language}
          onChange={changeLanguage}
          options={languageOptions}
          selectClassName="h-8 rounded-lg text-[13px]"
          className="w-[132px]"
        />
        <SaveIndicator state={saveState} isAuthed={isAuthed} />
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
          aria-label="Reset to starter code"
          title="Reset to starter code"
        >
          <RotateCcw size={15} />
        </button>
        <Button
          size="sm"
          variant="secondary"
          onClick={stableRun}
          disabled={busy}
          loading={busy && judge.mode === 'run'}
          title={`Run sample tests (${isMac() ? '⌘' : 'Ctrl'}+Enter)`}
        >
          <Play size={14} aria-hidden="true" /> Run
        </Button>
        <Button
          size="sm"
          variant="success"
          onClick={stableSubmit}
          disabled={busy}
          loading={busy && judge.mode === 'submit'}
          title={`Submit against hidden tests (${isMac() ? '⌘' : 'Ctrl'}+Shift+Enter)`}
        >
          <Upload size={14} aria-hidden="true" /> Submit
        </Button>
      </div>
    </div>
  );

  const guestBanner = !isAuthed && (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-primary/[0.08] px-3 py-2 text-[13px]">
      <span className="text-muted">You are exploring as a guest. Log in to run code, count attempts and earn XP.</span>
      <Button size="xs" to={`/login?next=${encodeURIComponent(`/problems/${slug}`)}`}>
        <LogIn size={13} aria-hidden="true" /> Log in
      </Button>
    </div>
  );

  const editor = (
    <CodeEditor
      path={`file:///retryout/${problem.slug}/main.${EXT[language] || 'txt'}`}
      language={monacoLanguage}
      value={code}
      onChange={handleCodeChange}
      onRun={stableRun}
      onSubmit={stableSubmit}
      onMount={(ed, monaco) => {
        editorRef.current = ed;
        monacoRef.current = monaco;
      }}
    />
  );

  const consoleProps = {
    problem,
    tab: consoleTab,
    onTabChange: (t) => openConsole(t),
    judge,
    selected,
    onSelect: setSelected,
    verdictHandlers,
    isAuthed,
    onSubmit: stableSubmit,
    onRetryRequest: () => (lastModeRef.current === 'submit' ? stableSubmit() : stableRun()),
    testcaseProps: {
      caseIndex,
      onCaseIndex: setCaseIndex,
      customInput,
      onCustomInput: setCustomInput,
      useCustom,
      onUseCustom: setUseCustom,
    },
  };

  const resetModal = (
    <Modal
      open={resetOpen}
      onClose={() => setResetOpen(false)}
      size="sm"
      title="Reset to the starter code?"
      description="Your current code for this language will be replaced. You can still undo with Ctrl+Z."
    >
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setResetOpen(false)}>
          Keep my code
        </Button>
        <Button variant="danger" onClick={resetToStarter} data-autofocus>
          Reset
        </Button>
      </div>
    </Modal>
  );

  const header = (
    <ProblemHeader
      problem={problem}
      progress={isAuthed ? progress || { status: 'todo', attempts: 0, failedAttempts: 0, solved: false } : null}
      attempt={attempt}
      onAskBuddy={() => setBuddyOpen(true)}
    />
  );

  if (!desktop) {
    return (
      <div className="pb-6">
        <div className="sticky top-16 z-20 border-b border-line bg-bg/85 backdrop-blur-xl">{header}</div>
        <section className="mx-2 mt-2 overflow-hidden rounded-2xl border border-line bg-surface/70">
          <div className="border-b border-line p-1.5">
            <Tabs tabs={leftTabs} value={leftTab} onChange={setLeftTab} size="sm" ariaLabel="Problem tabs" />
          </div>
          <div className="max-h-[70vh] overflow-y-auto p-4">{leftContent}</div>
        </section>
        <section className="mx-2 mt-2 overflow-hidden rounded-2xl border border-line bg-surface/70" aria-label="Code editor">
          {toolbar}
          {guestBanner}
          <div className="h-[60vh] min-h-[340px]">{editor}</div>
        </section>
        <div ref={consoleRef} className="mx-2 mt-2 overflow-hidden rounded-2xl border border-line">
          <ConsolePanel {...consoleProps} collapsible={false} collapsed={false} className="min-h-[220px]" />
        </div>
        {resetModal}
      </div>
    );
  }

  const consoleMax = Math.max(200, (rightRef.current?.clientHeight || 700) - 160);

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col">
      <div className="border-b border-line bg-bg/60 backdrop-blur-xl">{header}</div>
      <div ref={splitRef} className="flex min-h-0 flex-1 p-2">
        <section
          className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface/70"
          style={{ width: `${layout.left}%` }}
          aria-label="Problem"
        >
          <div className="shrink-0 border-b border-line p-1.5">
            <Tabs tabs={leftTabs} value={leftTab} onChange={setLeftTab} size="sm" ariaLabel="Problem tabs" />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">{leftContent}</div>
        </section>
        <Splitter
          axis="x"
          value={layout.left}
          onChange={(v) => updateLayout({ left: v })}
          min={26}
          max={64}
          containerRef={splitRef}
          label="Resize problem and editor panels"
        />
        <section
          ref={rightRef}
          className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface/70"
          aria-label="Code editor"
        >
          {toolbar}
          {guestBanner}
          <div className="min-h-0 flex-1">{editor}</div>
          {!layout.collapsed && (
            <Splitter
              axis="y"
              value={layout.console}
              onChange={(v) => updateLayout({ console: v })}
              min={140}
              max={consoleMax}
              containerRef={rightRef}
              label="Resize console"
              className="border-t border-line"
            />
          )}
          <ConsolePanel
            {...consoleProps}
            collapsed={layout.collapsed}
            onToggleCollapsed={() => updateLayout({ collapsed: !layout.collapsed })}
            className={layout.collapsed ? 'border-t border-line' : ''}
            style={{ height: layout.collapsed ? 44 : clamp(layout.console, 140, consoleMax) }}
          />
        </section>
      </div>
      {resetModal}
    </div>
  );
}
