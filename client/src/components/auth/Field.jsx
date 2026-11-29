import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';
import { cn } from '../../lib/utils.js';

/** Labelled input with inline error + hint, wired up for screen readers. */
export function Field({ label, error, hint, className, inputClassName, type = 'text', id: idProp, rightSlot, ...props }) {
  const autoId = useId();
  const id = idProp || autoId;
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          type={type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={cn('input', error && 'border-danger/70 focus:border-danger', rightSlot && 'pr-11', inputClassName)}
          {...props}
        />
        {rightSlot && <div className="absolute inset-y-0 right-1.5 flex items-center">{rightSlot}</div>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-danger-fg" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordField(props) {
  const [visible, setVisible] = useState(false);
  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      rightSlot={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      }
    />
  );
}

export function passwordChecks(password = '') {
  return [
    { id: 'len', label: '8+ characters', ok: password.length >= 8 },
    { id: 'letter', label: 'A letter', ok: /[A-Za-z]/.test(password) },
    { id: 'digit', label: 'A number', ok: /\d/.test(password) },
  ];
}

export function PasswordStrength({ password }) {
  const checks = passwordChecks(password);
  const score = checks.filter((c) => c.ok).length + (password.length >= 12 ? 1 : 0) + (/[^A-Za-z0-9]/.test(password) ? 1 : 0);
  const labels = ['Too weak', 'Too weak', 'Getting there', 'Good', 'Strong', 'Very strong'];
  const colors = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-cyan', 'bg-success', 'bg-success'];
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={cn('h-1 flex-1 rounded-full transition-colors', i < score ? colors[score] : 'bg-surface-2')} />
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {checks.map((c) => (
          <span key={c.id} className={c.ok ? 'text-success-fg' : 'text-muted'}>
            {c.ok ? '✓' : '○'} {c.label}
          </span>
        ))}
        {password && <span className="ml-auto font-medium text-muted">{labels[score]}</span>}
      </div>
    </div>
  );
}
