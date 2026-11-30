import { Bold, Code2, Eye, Link2, PenLine, SquareCode } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn, isMac } from '../../lib/utils.js';
import { Markdown } from '../ui/Markdown.jsx';

const TOOLS = [
  { id: 'bold', label: 'Bold', icon: Bold, before: '**', after: '**', placeholder: 'bold text' },
  { id: 'code', label: 'Inline code', icon: Code2, before: '`', after: '`', placeholder: 'code' },
  { id: 'block', label: 'Code block', icon: SquareCode, before: '\n```\n', after: '\n```\n', placeholder: 'your code here' },
  { id: 'link', label: 'Link', icon: Link2, before: '[', after: '](https://)', placeholder: 'link text' },
];

/**
 * Markdown textarea with Write / Preview tabs, a tiny formatting toolbar,
 * a character counter and Ctrl/Cmd + Enter to submit.
 */
export function MarkdownEditor({
  id,
  value,
  onChange,
  onSubmit,
  placeholder,
  label,
  rows = 5,
  maxLength = 4000,
  minLength = 0,
  autoFocus = false,
  invalid = false,
  compact = false,
  className,
}) {
  const [mode, setMode] = useState('write');
  const textareaRef = useRef(null);
  const submitKey = isMac() ? '⌘' : 'Ctrl';

  useEffect(() => {
    if (!autoFocus) return undefined;
    const t = setTimeout(() => textareaRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [autoFocus]);

  const insert = (tool) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || tool.placeholder;
    const next = `${value.slice(0, start)}${tool.before}${selected}${tool.after}${value.slice(end)}`;
    if (next.length > maxLength) return;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + tool.before.length, start + tool.before.length + selected.length);
    });
  };

  const onKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      onSubmit?.();
    }
  };

  const length = value.length;
  const remaining = Math.max(0, minLength - value.trim().length);

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border bg-surface-2/50 transition-[border-color,box-shadow]',
        'focus-within:border-primary/60 focus-within:shadow-[0_0_0_3px_rgba(124,92,255,0.2)]',
        invalid ? 'border-danger/70' : 'border-line',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-1.5 py-1">
        <div role="tablist" aria-label="Editor mode" className="flex items-center gap-0.5">
          {[
            { id: 'write', label: 'Write', icon: PenLine },
            { id: 'preview', label: 'Preview', icon: Eye },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => setMode(tab.id)}
              className={cn(
                'flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors',
                mode === tab.id ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg',
              )}
            >
              <tab.icon size={13} aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </div>
        {mode === 'write' && (
          <div className="flex items-center gap-0.5" role="toolbar" aria-label="Formatting">
            {TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => insert(tool)}
                aria-label={tool.label}
                title={tool.label}
                className={cn('grid h-7 w-7 place-items-center rounded-md text-muted transition hover:bg-surface hover:text-fg', compact && tool.id === 'link' && 'hidden sm:grid')}
              >
                <tool.icon size={14} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {mode === 'write' ? (
        <textarea
          id={id}
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          rows={rows}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={invalid || undefined}
          data-autofocus={autoFocus || undefined}
          className="block w-full resize-y bg-transparent px-3.5 py-2.5 text-[15px] leading-relaxed text-fg outline-none placeholder:text-muted/70"
        />
      ) : (
        <div className="max-h-[420px] overflow-y-auto px-3.5 py-3" style={{ minHeight: `${rows * 1.6 + 1.25}rem` }}>
          {value.trim() ? <Markdown>{value}</Markdown> : <p className="meta">Nothing to preview yet.</p>}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-line/60 px-3.5 py-1.5 text-[11px] text-muted">
        <span className="hidden sm:inline">
          Markdown supported · <span className="kbd">{submitKey}</span> + <span className="kbd">Enter</span> to post
        </span>
        <span className="sm:hidden">Markdown supported</span>
        <span className={cn('font-mono tabular-nums', length > maxLength * 0.9 && 'text-warning-fg')}>
          {remaining > 0 && length > 0 ? `${remaining} more to go · ` : ''}
          {length.toLocaleString('en-IN')}/{maxLength.toLocaleString('en-IN')}
        </span>
      </div>
    </div>
  );
}
