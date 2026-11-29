import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Bot,
  Calculator,
  Code,
  CornerDownLeft,
  LayoutDashboard,
  MessagesSquare,
  Moon,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Timer,
  Trophy,
  User,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { api } from '../../lib/api.js';
import { cn } from '../../lib/utils.js';
import { DifficultyBadge } from '../ui/Chip.jsx';

const PAGES = [
  { id: 'p-dashboard', label: 'Dashboard', hint: 'Your progress, streak and Retry Queue', to: '/dashboard', icon: LayoutDashboard, auth: true },
  { id: 'p-practice', label: 'Practice library', hint: 'DSA coding problems', to: '/practice', icon: Code },
  { id: 'p-aptitude', label: 'Aptitude practice', hint: 'Quant questions with explanations', to: '/aptitude', icon: Calculator },
  { id: 'p-test', label: 'Start a timed aptitude test', hint: '10 or 20 questions with a score report', to: '/aptitude?mode=test', icon: Timer },
  { id: 'p-retry', label: 'Retry Queue', hint: 'Problems waiting for your comeback', to: '/retry-queue', icon: RotateCcw, auth: true },
  { id: 'p-community', label: 'Community discussions', hint: 'Ask, share and help', to: '/community', icon: MessagesSquare },
  { id: 'p-stories', label: 'Retry Stories', hint: 'How persistence paid off', to: '/community?tab=stories', icon: BookOpen },
  { id: 'p-leaderboard', label: 'Leaderboard', hint: 'Weekly and all-time XP', to: '/leaderboard', icon: Trophy },
  { id: 'p-profile', label: 'My profile', hint: 'Badges, heatmap and Resilience Score', to: '/profile', icon: User, auth: true },
  { id: 'p-admin', label: 'Admin panel', hint: 'Manage problems and questions', to: '/admin', icon: Shield, admin: true },
];

function useDebounced(value, delay = 200) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function CommandPalette() {
  const { paletteOpen: open, setPaletteOpen: setOpen, askBuddy } = useUI();
  const { isAuthed, isAdmin } = useAuth();
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const debounced = useDebounced(query.trim());

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  useEffect(() => {
    if (!open) return undefined;
    setQuery('');
    setActive(0);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    setLoading(true);
    api
      .get('/problems', { params: { search: debounced || undefined, limit: debounced ? 8 : 5, sort: debounced ? 'relevance' : 'popular' } })
      .then(({ data }) => alive && setProblems(data.items || []))
      .catch(() => alive && setProblems([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [debounced, open]);

  const close = useCallback(() => setOpen(false), [setOpen]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (text) => !q || text.toLowerCase().includes(q);
    const pages = PAGES.filter((p) => (!p.auth || isAuthed) && (!p.admin || isAdmin)).filter((p) => match(`${p.label} ${p.hint}`));
    const actions = [
      { id: 'a-theme', label: 'Toggle light / dark mode', hint: 'Switch theme', icon: Moon, run: toggleTheme },
      {
        id: 'a-buddy',
        label: 'Ask Retry Buddy',
        hint: q ? `“${query.trim()}”` : 'Open the AI tutor',
        icon: Bot,
        run: () => askBuddy(q ? query.trim() : '', q ? 'custom' : 'open'),
      },
      { id: 'a-daily', label: "Today's daily challenge", hint: 'Bonus XP for solving it', icon: Sparkles, to: '/practice?daily=1' },
    ].filter((a) => a.id === 'a-buddy' || match(`${a.label} ${a.hint}`));
    const probs = problems.map((p) => ({
      id: `pr-${p.slug}`,
      label: p.title,
      hint: (p.topics || []).slice(0, 2).join(' · '),
      icon: Code,
      to: `/problems/${p.slug}`,
      difficulty: p.difficulty,
    }));
    return [
      { group: debounced ? 'Problems' : 'Popular problems', entries: probs },
      { group: 'Pages', entries: pages },
      { group: 'Actions', entries: actions },
    ].filter((g) => g.entries.length);
  }, [query, debounced, problems, isAuthed, isAdmin, toggleTheme, askBuddy]);

  const flat = useMemo(() => items.flatMap((g) => g.entries), [items]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const select = (entry) => {
    if (!entry) return;
    close();
    if (entry.run) entry.run();
    else if (entry.to) navigate(entry.to);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (flat.length ? (i + 1) % flat.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (flat.length ? (i - 1 + flat.length) % flat.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      select(flat[active]);
    }
  };

  let index = -1;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-start justify-center px-3 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={close} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: 'spring', bounce: 0.18, duration: 0.35 }}
            className="card relative w-full max-w-xl overflow-hidden p-0 shadow-glow"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search size={18} className="text-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search problems, pages, actions…"
                className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-muted"
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-list"
                aria-activedescendant={flat[active] ? `palette-${flat[active].id}` : undefined}
                aria-autocomplete="list"
              />
              <kbd className="kbd">Esc</kbd>
            </div>
            <div ref={listRef} id="palette-list" role="listbox" className="max-h-[56vh] overflow-y-auto p-2">
              {loading && !problems.length && (
                <div className="space-y-2 p-2" aria-hidden="true">
                  <div className="skeleton h-9" />
                  <div className="skeleton h-9" />
                </div>
              )}
              {items.map((group) => (
                <div key={group.group} role="group" aria-label={group.group} className="mb-1">
                  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{group.group}</p>
                  {group.entries.map((entry) => {
                    index += 1;
                    const i = index;
                    const Icon = entry.icon;
                    const selected = i === active;
                    return (
                      <div
                        key={entry.id}
                        id={`palette-${entry.id}`}
                        role="option"
                        aria-selected={selected}
                        data-index={i}
                        onMouseMove={() => setActive(i)}
                        onClick={() => select(entry)}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                          selected ? 'bg-primary/15 text-fg' : 'text-fg/85',
                        )}
                      >
                        <span
                          className={cn(
                            'grid h-8 w-8 shrink-0 place-items-center rounded-lg border',
                            selected ? 'border-primary/40 bg-primary/20 text-primary-fg' : 'border-line bg-surface-2 text-muted',
                          )}
                        >
                          <Icon size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{entry.label}</span>
                          {entry.hint && <span className="block truncate text-xs text-muted">{entry.hint}</span>}
                        </span>
                        {entry.difficulty && <DifficultyBadge difficulty={entry.difficulty} />}
                        {selected && <CornerDownLeft size={15} className="text-muted" aria-hidden="true" />}
                      </div>
                    );
                  })}
                </div>
              ))}
              {!loading && !flat.length && <p className="px-3 py-8 text-center text-sm text-muted">No matches. Try another word.</p>}
            </div>
            <div className="flex items-center justify-between border-t border-line px-4 py-2 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <kbd className="kbd">↑</kbd>
                <kbd className="kbd">↓</kbd> to move
                <kbd className="kbd ml-2">↵</kbd> to open
              </span>
              <span className="font-display font-semibold text-gradient">Retryout</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
