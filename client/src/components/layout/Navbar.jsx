import { AnimatePresence, motion } from 'framer-motion';
import {
  Calculator,
  ChevronDown,
  Code,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  RotateCcw,
  Search,
  Shield,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import { cn, isMac } from '../../lib/utils.js';
import { Logo } from '../brand/Logo.jsx';
import { Avatar } from '../ui/Avatar.jsx';
import { Button } from '../ui/Button.jsx';
import { ProgressBar } from '../ui/ProgressRing.jsx';
import { ThemeToggle } from '../ui/ThemeToggle.jsx';

const LINKS = [
  { to: '/practice', label: 'Practice', icon: Code },
  { to: '/aptitude', label: 'Aptitude', icon: Calculator },
  { to: '/community', label: 'Community', icon: MessagesSquare },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
];

function StreakCounter({ streak }) {
  const active = streak > 0;
  return (
    <Link
      to="/dashboard"
      title={active ? `${streak}-day streak. Keep it alive!` : 'Start a streak today'}
      aria-label={`${streak} day streak`}
      className={cn(
        'flex h-9 items-center gap-1.5 rounded-full border px-2.5 transition-colors',
        active ? 'border-warning/35 bg-warning/10 text-warning-fg hover:bg-warning/15' : 'border-line text-muted hover:text-fg',
      )}
    >
      <Flame size={17} className={active ? 'animate-flicker text-warning' : ''} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
      <span className="font-mono text-sm font-semibold tabular-nums">{streak}</span>
    </Link>
  );
}

function UserMenu({ user, isAdmin, onLogout }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(wrapRef, close, open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/profile', label: 'My profile', icon: User },
    { to: '/retry-queue', label: 'Retry Queue', icon: RotateCcw, badge: user.retryQueueCount || null },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin panel', icon: Shield }] : []),
  ];

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        className="flex items-center gap-1 rounded-full p-0.5 pr-1.5 transition hover:bg-surface-2"
      >
        <Avatar user={user} size={32} />
        <ChevronDown size={14} className={cn('text-muted transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="card absolute right-0 top-12 z-50 w-64 origin-top-right p-2"
          >
            <div className="px-3 pb-3 pt-2">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="font-medium text-primary-fg">
                  Lv {user.level?.level} · {user.level?.title}
                </span>
                <span className="font-mono text-muted">{user.xp} XP</span>
              </div>
              <ProgressBar value={user.level?.progress || 0} className="mt-1.5" height={6} label="Level progress" />
            </div>
            <div className="my-1 h-px bg-line" />
            {items.map(({ to, label, icon: Icon, badge }) => (
              <Link
                key={to}
                to={to}
                role="menuitem"
                onClick={close}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-fg/90 transition hover:bg-surface-2 hover:text-fg"
              >
                <Icon size={16} className="text-muted" aria-hidden="true" />
                {label}
                {badge ? (
                  <span className="ml-auto rounded-full bg-warning/15 px-2 text-[11px] font-semibold text-warning-fg">{badge}</span>
                ) : null}
              </Link>
            ))}
            <div className="my-1 h-px bg-line" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                onLogout();
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-danger-fg transition hover:bg-danger/10"
            >
              <LogOut size={16} aria-hidden="true" /> Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Navbar() {
  const { user, isAuthed, isAdmin, logout, status } = useAuth();
  const { setPaletteOpen } = useUI();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setMobileOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = isAuthed ? [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }, ...LINKS] : LINKS;
  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b transition-[background-color,border-color] duration-300',
        scrolled || mobileOpen ? 'glass border-line' : 'border-transparent bg-transparent',
      )}
    >
      <nav className="mx-auto flex h-16 max-w-none items-center gap-2 px-4 sm:px-6" aria-label="Main navigation">
        <Logo to={isAuthed ? '/dashboard' : '/'} />

        <ul className="ml-6 hidden items-center gap-0.5 lg:flex">
          {links.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn('relative rounded-lg px-3 py-2 text-sm font-medium transition-colors', isActive ? 'text-fg' : 'text-muted hover:text-fg')
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-pill"
                        className="absolute inset-0 rounded-lg bg-surface-2/90 ring-1 ring-line"
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface/60 px-2.5 text-sm text-muted transition hover:border-line-strong hover:text-fg md:w-52"
            aria-label="Search problems and pages"
          >
            <Search size={16} aria-hidden="true" />
            <span className="hidden md:inline">Search…</span>
            <span className="ml-auto hidden items-center gap-0.5 md:flex">
              <kbd className="kbd">{isMac() ? '⌘' : 'Ctrl'}</kbd>
              <kbd className="kbd">K</kbd>
            </span>
          </button>

          {isAuthed && <StreakCounter streak={user.streak || 0} />}
          <ThemeToggle className="hidden sm:flex" />

          {status === 'loading' ? (
            <span className="skeleton h-8 w-8 rounded-full" />
          ) : isAuthed ? (
            <UserMenu user={user} isAdmin={isAdmin} onLogout={handleLogout} />
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button variant="ghost" size="sm" to="/login">
                Log in
              </Button>
              <Button size="sm" to="/signup">
                Start retrying
              </Button>
            </div>
          )}

          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-fg lg:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-line lg:hidden"
          >
            <ul className="space-y-1 px-4 py-3">
              {links.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium',
                        isActive ? 'bg-surface-2 text-fg' : 'text-muted hover:bg-surface-2/60 hover:text-fg',
                      )
                    }
                  >
                    <Icon size={18} aria-hidden="true" /> {label}
                  </NavLink>
                </li>
              ))}
              <li className="flex items-center justify-between px-3 pt-2">
                <span className="text-sm text-muted">Theme</span>
                <ThemeToggle />
              </li>
              {!isAuthed && status !== 'loading' && (
                <li className="grid grid-cols-2 gap-2 pt-3">
                  <Button variant="secondary" to="/login">
                    Log in
                  </Button>
                  <Button to="/signup">Sign up</Button>
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
