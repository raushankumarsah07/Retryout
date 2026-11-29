import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Eye, Lightbulb, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../ui/Button.jsx';

const storageKey = (slug) => `ro:hints:${slug}`;

/** Hints open one at a time, so students try each nudge before reading the next. */
export function HintsTab({ slug, hints = [], onAskBuddy }) {
  const [shown, setShown] = useState(() => Number(localStorage.getItem(storageKey(slug))) || 0);

  useEffect(() => {
    setShown(Number(localStorage.getItem(storageKey(slug))) || 0);
  }, [slug]);

  const reveal = () => {
    const next = Math.min(hints.length, shown + 1);
    setShown(next);
    localStorage.setItem(storageKey(slug), String(next));
  };

  if (!hints.length) {
    return <p className="meta">No hints for this one. Retry Buddy can still give you a nudge.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/[0.07] p-4 text-[14px]">
        <Lightbulb size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
        <p className="text-muted">
          Hints are free and never cost XP. Spend a few minutes with each one before opening the next. That struggle is where the learning
          sticks.
        </p>
      </div>

      <ol className="space-y-3">
        {hints.map((hint, i) => {
          const open = i < shown;
          const nextUp = i === shown;
          return (
            <li key={i} className="overflow-hidden rounded-xl border border-line bg-surface-2/40">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <p className="flex items-center gap-2 font-display text-[15px] font-semibold">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/15 font-mono text-[12px] text-primary-fg">{i + 1}</span>
                  Hint {i + 1}
                </p>
                {!open &&
                  (nextUp ? (
                    <Button size="xs" variant="subtle" onClick={reveal}>
                      <Eye size={13} aria-hidden="true" /> Reveal
                    </Button>
                  ) : (
                    <span className="flex items-center gap-1 text-[12px] text-muted">
                      <Lock size={12} aria-hidden="true" /> Open hint {i} first
                    </span>
                  ))}
              </div>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    initial={{ height: 0, opacity: 0, filter: 'blur(6px)' }}
                    animate={{ height: 'auto', opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.35 }}
                  >
                    <p className="border-t border-line px-4 py-3 text-[14.5px] leading-relaxed">{hint}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>

      {onAskBuddy && (
        <Button variant="secondary" onClick={onAskBuddy}>
          <Bot size={16} className="text-primary-fg" aria-hidden="true" /> Still stuck? Ask Retry Buddy for a nudge
        </Button>
      )}
    </div>
  );
}
