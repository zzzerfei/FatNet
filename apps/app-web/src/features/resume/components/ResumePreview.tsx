import { useRef, useCallback } from 'react';
import { Loader2 } from 'lucide-react';

interface ResumePreviewProps {
  html: string;
  loading: boolean;
  error: string | null;
  onSectionClick?: (section: string, index: number | null) => void;
}

export function ResumePreview({ html, loading, error, onSectionClick }: ResumePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // iframe 内点击事件代理
  const handleIframeLoad = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument;
    if (!doc) return;

    // 点击事件
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const sectionEl = target.closest('[data-section]');
      if (!sectionEl) return;

      const section = sectionEl.getAttribute('data-section');
      if (!section) return;

      const indexAttr = sectionEl.getAttribute('data-index');
      const index = indexAttr !== null ? parseInt(indexAttr, 10) : null;

      onSectionClick?.(section, index);
    };

    doc.addEventListener('click', handleClick);

    // hover 样式
    const style = doc.createElement('style');
    style.textContent = `
      [data-section] { cursor: pointer; transition: all 0.15s ease; }
      [data-section]:hover { outline: 2px solid rgba(108,92,231,0.4); outline-offset: 2px; border-radius: 2px; background: rgba(108,92,231,0.02); }
    `;
    doc.head.appendChild(style);
  }, [onSectionClick]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
        <span className="ml-2 text-sm text-gray-500">加载预览...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-red-500">{error}</p>
      </div>
    );
  }

  if (!html) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-gray-400">暂无预览</p>
      </div>
    );
  }

  return (
    <iframe
      ref={iframeRef}
      srcDoc={html}
      onLoad={handleIframeLoad}
      className="w-[595px] min-h-[842px] border-0 bg-white"
      title="简历预览"
      sandbox="allow-same-origin allow-scripts"
    />
  );
}
