import { Link } from 'react-router-dom';
import { cn, prefersReducedMotion } from '../../lib/utils.js';

const VARIANTS = {
  primary:
    'text-white bg-gradient-brand shadow-[0_8px_24px_-10px_rgba(124,92,255,0.8)] hover:shadow-[0_12px_32px_-8px_rgba(124,92,255,0.9)] hover:brightness-110',
  secondary: 'glass text-fg hover:border-line-strong hover:bg-surface-2',
  ghost: 'text-muted hover:text-fg hover:bg-surface-2/80',
  outline: 'border border-line-strong text-fg hover:border-primary/60 hover:bg-primary/10',
  success: 'text-[#03140e] bg-success hover:brightness-110 shadow-[0_8px_24px_-10px_rgba(0,229,168,0.7)]',
  danger: 'text-white bg-danger hover:brightness-110 shadow-[0_8px_24px_-10px_rgba(255,77,109,0.7)]',
  subtle: 'bg-primary/12 text-primary-fg hover:bg-primary/20',
};

const SIZES = {
  xs: 'h-7 px-2.5 text-xs gap-1 rounded-lg',
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2.5 rounded-xl',
  icon: 'h-9 w-9 rounded-xl',
  'icon-sm': 'h-8 w-8 rounded-lg',
};

function spawnRipple(event) {
  const el = event.currentTarget;
  if (!el || prefersReducedMotion()) return;
  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = (event.clientX || rect.left + rect.width / 2) - rect.left - size / 2;
  const y = (event.clientY || rect.top + rect.height / 2) - rect.top - size / 2;
  const span = document.createElement('span');
  span.className = 'ripple';
  Object.assign(span.style, { width: `${size}px`, height: `${size}px`, left: `${x}px`, top: `${y}px` });
  el.appendChild(span);
  window.setTimeout(() => span.remove(), 700);
}

export function LoadingDots({ className }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-current"
          style={{ animation: `float 0.9s ${i * 0.15}s ease-in-out infinite`, '--float-rotate': '0deg' }}
        />
      ))}
    </span>
  );
}

export function Button({
  to,
  href,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  onClick,
  type = 'button',
  ref,
  ...props
}) {
  const classes = cn(
    'relative isolate inline-flex select-none items-center justify-center overflow-hidden font-semibold whitespace-nowrap',
    'transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55',
    VARIANTS[variant],
    SIZES[size],
    className,
  );

  const handleClick = (event) => {
    spawnRipple(event);
    onClick?.(event);
  };

  const content = loading ? (
    <>
      <LoadingDots />
      <span className="sr-only">Loading</span>
    </>
  ) : (
    children
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} onClick={handleClick} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a ref={ref} href={href} className={classes} onClick={handleClick} {...props}>
        {content}
      </a>
    );
  }
  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={handleClick}
      {...props}
    >
      {content}
    </button>
  );
}
