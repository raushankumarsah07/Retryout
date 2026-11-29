import { motion } from 'framer-motion';
import { useId, useRef } from 'react';
import { cn } from '../../lib/utils.js';

/**
 * Accessible tabs with an animated pill indicator.
 * tabs: [{ id, label, icon?: LucideIcon, count?: number }]
 */
export function Tabs({ tabs, value, onChange, className, size = 'md', ariaLabel = 'Tabs', fullWidth = false }) {
  const rawId = useId();
  const groupId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const refs = useRef({});

  const onKeyDown = (event, index) => {
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    onChange(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('flex items-center gap-1 overflow-x-auto rounded-xl border border-line bg-surface/60 p-1', className)}
    >
      {tabs.map((tab, index) => {
        const active = tab.id === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[tab.id] = el;
            }}
            role="tab"
            type="button"
            id={`${groupId}-tab-${tab.id}`}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              'relative shrink-0 rounded-lg font-medium transition-colors',
              size === 'sm' ? 'px-2 py-1.5 text-[13px] sm:px-2.5' : 'px-3.5 py-2 text-sm',
              fullWidth && 'flex-1',
              active ? 'text-fg' : 'text-muted hover:text-fg',
            )}
          >
            {active && (
              <motion.span
                layoutId={`tab-pill-${groupId}`}
                className="absolute inset-0 rounded-lg border border-line-strong bg-surface-2 shadow-sm"
                transition={{ type: 'spring', bounce: 0.18, duration: 0.45 }}
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1.5">
              {Icon && <Icon size={size === 'sm' ? 14 : 15} aria-hidden="true" />}
              {tab.label}
              {tab.count != null && (
                <span className="rounded-full bg-primary/15 px-1.5 text-[11px] font-semibold text-primary-fg">{tab.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
