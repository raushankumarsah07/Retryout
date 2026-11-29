import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils.js';

/** The official Retryout mark (circular retry arrow forming an R). */
export function LogoMark({ size = 36, className, spin = false, alt = '' }) {
  return (
    <picture>
      <source type="image/webp" srcSet="/brand/logo-128.webp 128w, /brand/logo-256.webp 256w, /brand/logo-512.webp 512w" sizes={`${size}px`} />
      <img
        src={size > 96 ? '/brand/logo-256.png' : '/brand/logo-128.png'}
        srcSet="/brand/logo-64.png 64w, /brand/logo-128.png 128w, /brand/logo-256.png 256w, /brand/logo-512.png 512w"
        sizes={`${size}px`}
        width={size}
        height={size}
        alt={alt}
        draggable="false"
        className={cn('shrink-0 select-none', spin && 'animate-spin-slow', className)}
        style={{ width: size, height: size }}
      />
    </picture>
  );
}

export function Wordmark({ className }) {
  return <span className={cn('font-display font-bold tracking-tight text-gradient', className)}>Retryout</span>;
}

/** Logo + gradient wordmark. The mark does a full "retry" spin on hover. */
export function Logo({ size = 34, to = '/', className, wordmarkClassName, showWordmark = true }) {
  const content = (
    <>
      <span className="relative grid place-items-center">
        <span className="absolute inset-0 rounded-full bg-primary/40 opacity-0 blur-md transition-opacity duration-500 group-hover:opacity-100" />
        <LogoMark
          size={size}
          alt=""
          className="relative transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-[360deg]"
        />
      </span>
      {showWordmark && <Wordmark className={cn('text-[22px] leading-none', wordmarkClassName)} />}
    </>
  );
  if (!to) return <span className={cn('group inline-flex items-center gap-2.5', className)}>{content}</span>;
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5 rounded-full', className)} aria-label="Retryout home">
      {content}
    </Link>
  );
}
