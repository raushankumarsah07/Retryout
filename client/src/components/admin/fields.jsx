import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { Field } from '../auth/Field.jsx';

/** Toggle-chip multi-select for topics / company tags. */
export function ChipGroup({ label, options, value = [], onChange, hint }) {
  const toggle = (opt) => onChange(value.includes(opt) ? value.filter((v) => v !== opt) : [...value, opt]);
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = value.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(opt)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                active ? 'border-primary/60 bg-primary/15 text-primary-fg' : 'border-line bg-surface-2/60 text-muted hover:text-fg',
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {hint && <p className="meta mt-1.5">{hint}</p>}
    </fieldset>
  );
}

/** Editable list of short strings (hints, solution tags). */
export function StringListEditor({ label, items = [], onChange, placeholder = 'Add item…', max = 20 }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v || items.includes(v) || items.length >= max) return;
    onChange([...items, v]);
    setDraft('');
  };
  return (
    <div>
      <span className="label">{label}</span>
      {items.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {items.map((item, i) => (
            <li key={`${item}-${i}`} className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2/70 py-0.5 pl-2.5 pr-1 text-xs">
              {item}
              <button
                type="button"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                className="grid h-5 w-5 place-items-center rounded-full text-muted transition hover:bg-danger/15 hover:text-danger-fg"
                aria-label={`Remove ${item}`}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          className="input h-9 flex-1 text-sm"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          maxLength={500}
        />
        <Button type="button" variant="secondary" size="sm" onClick={add} disabled={!draft.trim() || items.length >= max}>
          <Plus size={14} aria-hidden="true" /> Add
        </Button>
      </div>
    </div>
  );
}

/** Section wrapper used inside the big admin forms. */
export function FormSection({ title, description, children, className }) {
  return (
    <div className={cn('rounded-2xl border border-line bg-surface-2/30 p-4 sm:p-5', className)}>
      <h3 className="font-display text-[15px] font-bold">{title}</h3>
      {description && <p className="meta mt-0.5 mb-4">{description}</p>}
      {!description && <div className="mb-4" />}
      <div className="space-y-4">{children}</div>
    </div>
  );
}
