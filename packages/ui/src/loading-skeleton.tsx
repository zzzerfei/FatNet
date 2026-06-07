import { cn } from './lib/utils';

export interface LoadingSkeletonProps {
  lines?: number;
  type?: 'card' | 'list' | 'text';
  className?: string;
}

export function LoadingSkeleton({ lines = 3, type = 'text', className }: LoadingSkeletonProps) {
  if (type === 'card') {
    return (
      <div className={cn('animate-pulse rounded-lg border bg-card p-6', className)}>
        <div className="mb-4 h-4 w-3/4 rounded bg-muted" />
        <div className="space-y-2">
          <div className="h-3 w-full rounded bg-muted" />
          <div className="h-3 w-5/6 rounded bg-muted" />
          <div className="h-3 w-4/6 rounded bg-muted" />
        </div>
      </div>
    );
  }

  if (type === 'list') {
    return (
      <div className={cn('animate-pulse space-y-4', className)}>
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 rounded bg-muted" />
              <div className="h-3 w-2/3 rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('animate-pulse space-y-3', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-3 rounded bg-muted"
          style={{ width: `${Math.max(40, 100 - i * 15)}%` }}
        />
      ))}
    </div>
  );
}
