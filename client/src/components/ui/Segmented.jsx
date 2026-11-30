import { motion } from 'framer-motion';
import { useId, useRef } from 'react';
import { cn } from '../../lib/utils.js';

/**
 * Compact single-choice toggle (radio group) with the same animated pill as Tabs.
 * options: [{ value, label, icon?: LucideIcon }]
 */
export function Segmented({ options, value, onChange, ariaLabel, className }) {
  const groupId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const refs = useRef({});

  const onKeyDown = (event, index) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = options[(index + step + options.length) % options.length];
    onChange(next.value);
    refs.current[next.value]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn('inline-flex items-center gap-0.5 rounded-xl border border-line bg-surface/60 p-1', className)}>
      {options.map((option, index) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[option.value] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              'relative rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors',
              active ? 'text-fg' : 'text-muted hover:text-fg',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-pill-${groupId}`}
                className="absolute inset-0 rounded-lg border border-line-strong bg-surface-2 shadow-sm"
                transition={{ type: 'spring', bounce: 0.18, duration: 0.4 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {Icon && <Icon size={14} aria-hidden="true" />}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
