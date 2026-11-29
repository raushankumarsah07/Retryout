import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { cn } from '../../lib/utils.js';

/** The big "Retry" call to action: a circular arrow that spins on hover, with a soft pulse. */
export function RetryButton({ onClick, label = 'Retry', className, size = 'lg', autoFocus = false }) {
  const big = size === 'lg';
  return (
    <motion.button
      type="button"
      onClick={onClick}
      autoFocus={autoFocus}
      whileTap={{ scale: 0.95 }}
      animate={{
        boxShadow: [
          '0 0 0 0 rgba(124,92,255,0.55), 0 10px 30px -10px rgba(124,92,255,0.8)',
          '0 0 0 12px rgba(124,92,255,0), 0 10px 30px -10px rgba(124,92,255,0.8)',
        ],
      }}
      transition={{ boxShadow: { duration: 1.8, repeat: Infinity, ease: 'easeOut' } }}
      className={cn(
        'group relative inline-flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-brand font-display font-bold text-white',
        big ? 'h-14 gap-3 px-7 text-lg' : 'h-10 gap-2 px-4 text-sm',
        className,
      )}
    >
      <span className="absolute inset-0 bg-white/0 transition-colors group-hover:bg-white/10" aria-hidden="true" />
      <RotateCcw
        size={big ? 24 : 18}
        strokeWidth={2.4}
        aria-hidden="true"
        className="relative transition-transform duration-700 ease-out group-hover:-rotate-[360deg] group-focus-visible:-rotate-[360deg]"
      />
      <span className="relative">{label}</span>
    </motion.button>
  );
}
