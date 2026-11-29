import { motion } from 'framer-motion';
import { Check, CornerDownLeft, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { OPTION_KEYS, topicMeta } from '../../lib/aptitude.js';
import { cn } from '../../lib/utils.js';
import { DifficultyBadge } from '../ui/Chip.jsx';
import { Markdown } from '../ui/Markdown.jsx';

const isTyping = () => {
  const el = document.activeElement;
  return el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);
};

export function TopicTag({ topic, className }) {
  const { icon: Icon, color } = topicMeta(topic);
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold', className)}
      style={{ borderColor: `${color}55`, background: `${color}1a`, color }}
    >
      <Icon size={13} aria-hidden="true" /> {topic}
    </span>
  );
}

/**
 * One aptitude question: MCQ options (keys A-D or 1-4) or a numeric answer box.
 * `result` = { isCorrect, yourAnswer, correctAnswer? } colours the options after grading.
 */
export function QuestionCard({
  question,
  value,
  onChange,
  onSubmit,
  locked = false,
  result = null,
  label,
  extras,
  shakeKey = 0,
  keyboard = true,
  autoFocus = true,
  bare = false,
  className,
}) {
  const inputRef = useRef(null);
  const isMcq = question.type === 'mcq';

  useEffect(() => {
    if (!keyboard || !isMcq || locked) return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping()) return;
      const k = e.key.toUpperCase();
      let i = OPTION_KEYS.indexOf(k);
      if (i === -1 && /^[1-9]$/.test(k)) i = Number(k) - 1;
      if (i >= 0 && i < question.options.length) {
        e.preventDefault();
        onChange(question.options[i]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboard, isMcq, locked, question, onChange]);

  useEffect(() => {
    if (!isMcq && autoFocus && !locked) inputRef.current?.focus({ preventScroll: true });
  }, [question.id, isMcq, autoFocus, locked]);

  return (
    <motion.article
      key={shakeKey}
      animate={shakeKey ? { x: [0, -12, 11, -8, 6, -3, 0] } : undefined}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
      className={cn(!bare && 'card p-5 sm:p-6', className)}
      aria-label={label || 'Question'}
    >
      {!bare && (
        <header className="flex flex-wrap items-center gap-2">
          <TopicTag topic={question.topic} />
          <DifficultyBadge difficulty={question.difficulty} />
          {label && <span className="meta">{label}</span>}
          {extras && <div className="ml-auto flex items-center gap-2">{extras}</div>}
        </header>
      )}

      <Markdown className={cn('text-[17px] leading-relaxed text-fg', !bare && 'mt-4')}>{question.question}</Markdown>

      {isMcq ? (
        <div role="radiogroup" aria-label="Answer options" className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {question.options.map((option, i) => {
            const selected = value === option;
            const isRight = result && result.correctAnswer != null && option === result.correctAnswer;
            const isWrongPick = result && !result.isCorrect && option === result.yourAnswer;
            const isRightPick = result && result.isCorrect && option === result.yourAnswer;
            return (
              <motion.button
                key={option}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={locked}
                onClick={() => onChange(option)}
                whileHover={locked ? undefined : { y: -2 }}
                whileTap={locked ? undefined : { scale: 0.98 }}
                className={cn(
                  'group flex min-h-[56px] items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-[15px] transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
                  isRightPick || isRight
                    ? 'border-success/60 bg-success/12 text-fg'
                    : isWrongPick
                      ? 'border-danger/60 bg-danger/10 text-fg'
                      : selected
                        ? 'border-primary/70 bg-primary/12 text-fg shadow-[0_0_0_1px_rgba(124,92,255,0.35),0_10px_30px_-18px_rgba(124,92,255,0.9)]'
                        : 'border-line bg-surface-2/50 hover:border-line-strong hover:bg-surface-2',
                  locked && !(isRightPick || isRight || isWrongPick) && 'opacity-60',
                )}
              >
                <span
                  className={cn(
                    'grid h-8 w-8 shrink-0 place-items-center rounded-lg border font-mono text-[13px] font-semibold transition-colors',
                    isRightPick || isRight
                      ? 'border-success bg-success text-[#03140e]'
                      : isWrongPick
                        ? 'border-danger bg-danger text-white'
                        : selected
                          ? 'border-primary bg-primary text-white'
                          : 'border-line-strong text-muted group-hover:text-fg',
                  )}
                  aria-hidden="true"
                >
                  {isRightPick || isRight ? <Check size={16} strokeWidth={3} /> : isWrongPick ? <X size={16} strokeWidth={3} /> : OPTION_KEYS[i]}
                </span>
                <span className="font-medium">{option}</span>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!locked) onSubmit?.();
          }}
        >
          <label htmlFor={`answer-${question.id}`} className="mb-1.5 block text-sm font-medium">
            Your answer
          </label>
          <div className="relative max-w-sm">
            <input
              id={`answer-${question.id}`}
              ref={inputRef}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              maxLength={40}
              value={value}
              disabled={locked}
              onChange={(e) => onChange(e.target.value)}
              placeholder="e.g. 42 or 7.5"
              aria-describedby={locked ? undefined : `answer-help-${question.id}`}
              aria-invalid={result ? !result.isCorrect : undefined}
              className={cn(
                'input h-12 pr-12 font-mono text-lg',
                result && (result.isCorrect ? 'border-success/70 text-success-fg' : 'border-danger/70 text-danger-fg'),
              )}
            />
            <span className="kbd pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true">
              <CornerDownLeft size={12} />
            </span>
          </div>
          {!locked && (
            <p id={`answer-help-${question.id}`} className="meta mt-1.5">
              Type a number. Formats like 1,250, 12.5%, ₹480 or 3/4 work too.
            </p>
          )}
        </form>
      )}
    </motion.article>
  );
}
