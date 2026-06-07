import type { ReactNode } from 'react';
import { AlertCircle, RotateCw } from 'lucide-react';
import { cn } from './lib/utils';
import { Button } from './components/button';

export interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({ title, description, onRetry, action, className }: ErrorStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center', className)}>
      <div className="mb-4 text-destructive">
        <AlertCircle className="h-12 w-12" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>}
      <div className="mt-4 flex gap-2">
        {action}
        {onRetry && (
          <Button variant="outline" onClick={onRetry}>
            <RotateCw className="h-4 w-4 mr-1" />
            重试
          </Button>
        )}
      </div>
    </div>
  );
}
