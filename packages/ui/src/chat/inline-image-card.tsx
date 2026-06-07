import { useState } from 'react';
import { cn } from '../lib/utils';

export interface InlineImageCardProps {
  src: string;
  alt?: string;
  onClick?: () => void;
  className?: string;
}

export function InlineImageCard({ src, alt, onClick, className }: InlineImageCardProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={cn(
        'relative max-w-[320px] rounded-xl overflow-hidden cursor-pointer',
        'border border-border/50 hover:border-border transition-colors',
        className,
      )}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      {/* 骨架屏：加载完成前显示 */}
      {!loaded && (
        <div className="w-full h-48 bg-muted animate-pulse rounded-xl" />
      )}
      <img
        src={src}
        alt={alt ?? ''}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        className={cn(
          'w-full h-auto rounded-xl transition-opacity duration-200',
          loaded ? 'opacity-100' : 'opacity-0 absolute inset-0',
        )}
        style={{ maxHeight: 400, objectFit: 'contain' }}
      />
    </div>
  );
}
