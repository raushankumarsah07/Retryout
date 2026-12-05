import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '../brand/Logo.jsx';

const COLUMNS = [
  {
    title: 'Practice',
    links: [
      { to: '/practice', label: 'DSA problems' },
      { to: '/aptitude', label: 'Quant aptitude' },
      { to: '/aptitude?mode=test', label: 'Timed tests' },
      { to: '/retry-queue', label: 'Retry Queue' },
    ],
  },
  {
    title: 'Community',
    links: [
      { to: '/community', label: 'Discussions' },
      { to: '/community?tab=stories', label: 'Retry Stories' },
      { to: '/leaderboard', label: 'Leaderboard' },
    ],
  },
  {
    title: 'You',
    links: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/profile', label: 'Profile & badges' },
      { to: '/signup', label: 'Create account' },
    ],
  },
];

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto grid max-w-none gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted">
            Placement prep built on one idea: failure is data, and every retry makes you stronger.
          </p>
          <p className="mt-4 font-display text-lg font-semibold">
            Fail. Retry. <span className="text-gradient">Crack it.</span>
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.12em] text-muted">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm text-fg/80 transition hover:text-primary-fg">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-none flex-col items-center justify-between gap-2 px-4 py-5 text-[13px] text-muted sm:flex-row sm:px-6">
          <p>© {year} Retryout. Fail. Retry. Crack it.</p>
          <p className="flex items-center gap-1.5">
            Built with <Heart size={13} className="text-danger" fill="currentColor" aria-label="love" /> for engineering students
            chasing their first offer.
          </p>
        </div>
      </div>
    </footer>
  );
}
