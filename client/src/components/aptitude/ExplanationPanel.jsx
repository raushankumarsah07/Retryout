import { motion } from 'framer-motion';
import { BookOpenCheck, Zap } from 'lucide-react';
import { cn } from '../../lib/utils.js';
import { Markdown } from '../ui/Markdown.jsx';

/** Correct answer, numbered steps and the exam shortcut. */
export function ExplanationPanel({ solution, className, delay = 0.15, title = 'Step-by-step solution' }) {
  if (!solution) return null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn('rounded-2xl border border-line bg-surface/70 p-4 sm:p-5', className)}
      aria-label={title}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-base font-semibold">
          <BookOpenCheck size={18} className="text-primary-fg" aria-hidden="true" /> {title}
        </h3>
        <span className="rounded-full border border-success/40 bg-success/10 px-3 py-1 font-mono text-[13px] font-semibold text-success-fg">
          Answer: {solution.correctAnswer}
        </span>
      </div>
      <Markdown className="mt-3 text-[15px]">{solution.explanation}</Markdown>
      {solution.shortcut && (
        <div className="mt-4 flex gap-3 rounded-xl border border-warning/35 bg-warning/10 px-3.5 py-3">
          <Zap size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-warning-fg">Exam shortcut</p>
            <Markdown className="mt-1 text-[14.5px]">{solution.shortcut}</Markdown>
          </div>
        </div>
      )}
    </motion.section>
  );
}
