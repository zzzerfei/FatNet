import { clsx } from 'clsx';

interface StatCardProps {
  label: string;
  value: string | number;
  trend?: { direction: 'up' | 'down'; value: string };
  variant?: 'default' | 'success' | 'health';
}

export function StatCard({ label, value, trend, variant = 'default' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-accent/30 p-5 transition-colors hover:bg-accent/50">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div
        className={clsx(
          'mt-2 text-3xl font-bold tabular-nums',
          variant === 'success' && 'text-success',
          variant === 'health' && 'text-success',
        )}
      >
        {variant === 'health' && (
          <span className="mr-2 inline-block h-3 w-3 rounded-full bg-success" />
        )}
        {value}
      </div>
      {trend && (
        <div
          className={clsx(
            'mt-2 text-xs',
            trend.direction === 'up' ? 'text-success' : 'text-destructive',
          )}
        >
          {trend.direction === 'up' ? '↑' : '↓'} {trend.value}
        </div>
      )}
    </div>
  );
}