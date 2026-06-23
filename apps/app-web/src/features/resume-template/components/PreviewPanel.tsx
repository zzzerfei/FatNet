import { useState, useEffect, useRef, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { previewTemplate } from '../api/resumeTemplateApi';

interface PreviewPanelProps {
  htmlTemplate: string;
  cssTemplate: string;
}

// A4 纸张尺寸（px，96dpi）
const A4_WIDTH = 595;
const A4_HEIGHT = 842;

export function PreviewPanel({ htmlTemplate, cssTemplate }: PreviewPanelProps) {
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(false);
  const [scale, setScale] = useState(0.5);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 根据容器尺寸计算缩放比
  const updateScale = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const { width, height } = container.getBoundingClientRect();
    const padding = 32; // 上下左右各 16px padding
    const scaleX = (width - padding) / A4_WIDTH;
    const scaleY = (height - padding) / A4_HEIGHT;
    setScale(Math.min(scaleX, scaleY, 1)); // 最大不超过 1
  }, []);

  useEffect(() => {
    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [updateScale]);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      if (!htmlTemplate.trim()) return;
      setLoading(true);
      try {
        const result = await previewTemplate(htmlTemplate, cssTemplate);
        setHtml(result);
      } catch {
        setHtml('<p style="color:red;padding:20px;">预览渲染失败</p>');
      } finally {
        setLoading(false);
      }
    }, 500);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [htmlTemplate, cssTemplate]);

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60">
          <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
        </div>
      )}
      <div
        className="origin-top-left"
        style={{
          width: A4_WIDTH,
          height: A4_HEIGHT,
          transform: `scale(${scale})`,
          boxShadow: '0 2px 16px rgba(0,0,0,0.08)',
          borderRadius: 2,
          overflow: 'hidden',
          background: 'white',
        }}
      >
        <iframe
          srcDoc={html}
          style={{ width: A4_WIDTH, height: A4_HEIGHT, border: 0 }}
          title="模板预览"
          sandbox="allow-same-origin allow-scripts"
        />
      </div>
    </div>
  );
}
