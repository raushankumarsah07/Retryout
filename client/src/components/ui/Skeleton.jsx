import { cn } from '../../lib/utils.js';

export function Skeleton({ className, style }) {
  return <div className={cn('skeleton', className)} style={style} aria-hidden="true" />;
}

export function SkeletonText({ lines = 3, className }) {
  return (
    <div className={cn('space-y-2.5', className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-3.5" style={{ width: `${i === lines - 1 ? 60 : 100 - i * 6}%` }} />
      ))}
    </div>
  );
}

export function SkeletonCard({ className, lines = 3 }) {
  return (
    <div className={cn('card p-5', className)} aria-hidden="true">
      <Skeleton className="mb-4 h-5 w-1/3" />
      <SkeletonText lines={lines} />
    </div>
  );
}

/** Full-page loading state that matches the app layout (no spinners). */
export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-none px-4 py-10 sm:px-6" role="status" aria-label="Loading">
      <Skeleton className="mb-3 h-9 w-64" />
      <Skeleton className="mb-8 h-4 w-96 max-w-full" />
      <div className="grid gap-5 md:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <SkeletonCard className="mt-5" lines={6} />
    </div>
  );
}
