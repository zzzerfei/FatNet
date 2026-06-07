import { useEffect, useRef, useState, memo } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

/**
 * Mermaid 图表渲染组件
 *
 * 在 Markdown 代码块中检测 language-mermaid，异步渲染图表。
 * 渲染中显示骨架屏，完成后显示 SVG。自动适配 dark mode。
 */

interface MermaidChartProps {
  code: string;
  className?: string;
}

function MermaidChartBase({ code, className }: MermaidChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;

    const render = async () => {
      try {
        const isDark = document.documentElement.classList.contains('dark');
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? 'dark' : 'default',
          securityLevel: 'loose',
        });

        const id = `mermaid-${Math.random().toString(36).slice(2, 10)}`;
        const { svg } = await mermaid.render(id, code.trim());

        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '图表渲染失败');
          setLoading(false);
        }
      }
    };

    render();
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (error) {
    return (
      <div className={cn('mermaid-chart mermaid-chart-error', className)}>
        <p className="text-xs text-destructive">图表渲染失败</p>
        <pre className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">{code}</pre>
      </div>
    );
  }

  return (
    <div className={cn('mermaid-chart', className)}>
      {loading && (
        <div className="mermaid-chart-skeleton">
          <div className="mermaid-chart-shimmer" />
          <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'oklch(0.58 0.22 265)' }} />
          <span className="text-xs" style={{ color: 'oklch(0.545 0.030 266)' }}>
            渲染图表中...
          </span>
        </div>
      )}
      <div ref={containerRef} className={cn(loading && 'hidden')} style={{ overflowX: 'auto' }} />
    </div>
  );
}

export const MermaidChart = memo(MermaidChartBase);
