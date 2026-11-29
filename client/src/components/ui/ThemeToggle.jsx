import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { cn } from '../../lib/utils.js';

/** Animated sun/moon switch. */
export function ThemeToggle({ className }) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      onClick={toggleTheme}
      className={cn(
        'relative flex h-8 w-[58px] shrink-0 items-center rounded-full border border-line p-1 transition-colors',
        dark ? 'justify-end bg-[#151c2f]' : 'justify-start bg-[#e7ebf6]',
        className,
      )}
    >
      <Sun size={12} className={cn('absolute left-2 transition-opacity', dark ? 'opacity-40 text-muted' : 'opacity-0')} aria-hidden="true" />
      <Moon size={12} className={cn('absolute right-2 transition-opacity', dark ? 'opacity-0' : 'opacity-40 text-muted')} aria-hidden="true" />
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 32 }}
        className={cn(
          'relative z-10 grid h-6 w-6 place-items-center rounded-full text-white shadow-md',
          dark ? 'bg-gradient-to-br from-[#7C5CFF] to-[#3b2a99]' : 'bg-gradient-to-br from-[#FFB020] to-[#ff7a1a]',
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={{ rotate: -120, scale: 0.3, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 120, scale: 0.3, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="grid place-items-center"
          >
            {dark ? <Moon size={13} aria-hidden="true" /> : <Sun size={13} aria-hidden="true" />}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </button>
  );
}
