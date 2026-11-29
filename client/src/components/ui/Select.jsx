import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { cn } from '../../lib/utils.js';

/**
 * Styled native <select>: keyboard and screen-reader friendly on every device.
 * options: [{ value, label }]
 */
export function Select({ value, onChange, options, label, hideLabel = true, icon: Icon, className, selectClassName, ...props }) {
  const id = useId();
  return (
    <div className={cn('relative', className)}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'label'}>
        {label}
      </label>
      <div className="relative flex items-center">
        {Icon && <Icon size={15} className="pointer-events-none absolute left-3 text-muted" aria-hidden="true" />}
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'input h-10 cursor-pointer appearance-none py-0 pr-9 text-sm font-medium',
            Icon ? 'pl-9' : 'pl-3',
            selectClassName,
          )}
          {...props}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown size={15} className="pointer-events-none absolute right-3 text-muted" aria-hidden="true" />
      </div>
    </div>
  );
}
