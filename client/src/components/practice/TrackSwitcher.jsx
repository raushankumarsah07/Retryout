import { Calculator, Code } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/utils.js';

const TRACKS = [
  { to: '/practice', label: 'DSA Coding', hint: 'Code in C++, Java, Python, JS', icon: Code },
  { to: '/aptitude', label: 'Quant Aptitude', hint: 'MCQs, shortcuts and timed tests', icon: Calculator },
];

/** Switch between the two practice tracks. */
export function TrackSwitcher({ className }) {
  return (
    <nav aria-label="Practice tracks" className={cn('inline-flex rounded-2xl border border-line bg-surface/60 p-1', className)}>
      {TRACKS.map(({ to, label, hint, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-2.5 rounded-xl px-3.5 py-2 transition-all sm:px-4',
              isActive
                ? 'bg-gradient-brand text-white shadow-[0_8px_24px_-12px_rgba(124,92,255,0.9)]'
                : 'text-muted hover:bg-surface-2 hover:text-fg',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={18} aria-hidden="true" />
              <span className="text-left leading-tight">
                <span className="block text-sm font-semibold">{label}</span>
                <span className={cn('hidden text-[11px] sm:block', isActive ? 'text-white/80' : 'text-muted')}>{hint}</span>
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
