import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { X, Minus, Plus, List, BookOpen } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { cn } from '../lib/utils';
import { PROSE_CLASSES, getMarkdownComponents, REMARK_PLUGINS } from './markdown-shared';

/**
 * 长文阅读面板
 *
 * 当 AI 回复超过阈值（默认 500 字符）时，提供"长文阅读"按钮，
 * 在右侧面板中用更舒适的排版展示内容。
 *
 * 特性：
 * - TOC 目录（hover 显示）
 * - 阅读进度条
 * - 字体大小调节
 * - 字数统计
 */

const ARTICLE_THRESHOLD = 500;
const FONT_SIZES = [14, 16, 18, 20] as const;

interface TocItem {
  id: string;
  level: number;
  text: string;
}

function extractToc(content: string): TocItem[] {
  const headings: TocItem[] = [];
  const regex = /^(#{1,4})\s+(.+)$/gm;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const level = match[1].length;
    const text = match[2].trim();
    const id = text
      .toLowerCase()
      .replace(/[^\w\u4e00-\u9fff]+/g, '-')
      .replace(/^-|-$/g, '');
    headings.push({ id, level, text });
  }
  return headings;
}

interface ArticlePanelProps {
  content: string;
  onClose: () => void;
  className?: string;
}

export function ArticlePanel({ content, onClose, className }: ArticlePanelProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [fontIdx, setFontIdx] = useState(1); // default 16px
  const [showToc, setShowToc] = useState(false);

  const toc = useMemo(() => extractToc(content), [content]);
  const fontSize = FONT_SIZES[fontIdx];
  const wordCount = content.length;

  const handleScroll = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const pct =
      scrollHeight <= clientHeight ? 100 : (scrollTop / (scrollHeight - clientHeight)) * 100;
    setProgress(Math.min(100, Math.max(0, pct)));
  }, []);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const scrollToHeading = useCallback((id: string) => {
    const el = bodyRef.current?.querySelector(`[data-heading="${id}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // Inject data-heading attributes into rendered markdown headings
  const markdownComponents = useMemo(() => {
    const base = getMarkdownComponents();
    const headingTags = ['h1', 'h2', 'h3', 'h4'] as const;
    const wrapped: Record<string, React.ComponentType<React.HTMLAttributes<HTMLElement>>> = {};
    for (const tag of headingTags) {
      const BaseComp = base[tag as keyof typeof base] as
        | React.ComponentType<React.HTMLAttributes<HTMLElement>>
        | undefined;
      wrapped[tag] = ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => {
        const text = String(children);
        const id = text
          .toLowerCase()
          .replace(/[^\w\u4e00-\u9fff]+/g, '-')
          .replace(/^-|-$/g, '');
        if (BaseComp) {
          return (
            <BaseComp data-heading={id} {...props}>
              {children}
            </BaseComp>
          );
        }
        const Tag = tag as string;
        return React.createElement(Tag, { 'data-heading': id, ...props }, children);
      };
    }
    return { ...base, ...wrapped };
  }, []);

  return (
    <div className={cn('article-panel', className)}>
      {/* Progress bar */}
      <div className="article-progress" style={{ width: `${progress}%` }} />

      {/* Header */}
      <div className="article-panel-header">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4" style={{ color: 'oklch(0.58 0.22 265)' }} />
          <h3 className="article-panel-title">长文阅读</h3>
        </div>
        <div className="flex items-center gap-1">
          {/* Font size controls */}
          <button
            className="chat-action-btn"
            onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
            disabled={fontIdx === 0}
            title="缩小字体"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="text-[10px] text-muted-foreground tabular-nums w-8 text-center">
            {fontSize}px
          </span>
          <button
            className="chat-action-btn"
            onClick={() => setFontIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
            disabled={fontIdx === FONT_SIZES.length - 1}
            title="放大字体"
          >
            <Plus className="h-3 w-3" />
          </button>
          {/* TOC toggle */}
          {toc.length > 0 && (
            <button
              className={cn('chat-action-btn', showToc && 'text-primary')}
              onClick={() => setShowToc((v) => !v)}
              title="目录"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          )}
          <button onClick={onClose} className="chat-action-btn" type="button" title="关闭">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* TOC sidebar */}
      {showToc && toc.length > 0 && (
        <div className="article-toc-visible">
          <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-2 py-1.5">
            目录
          </div>
          {toc.map((item) => (
            <button
              key={item.id}
              className="article-toc-item"
              data-level={item.level}
              onClick={() => scrollToHeading(item.id)}
            >
              {item.text}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div
        ref={bodyRef}
        className="article-panel-body"
        style={{ '--article-font-size': `${fontSize / 16}rem` } as React.CSSProperties}
      >
        <div className={PROSE_CLASSES}>
          <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={markdownComponents}>
            {content}
          </ReactMarkdown>
        </div>
      </div>

      {/* Footer */}
      <div className="article-footer">
        <span>{wordCount} 字</span>
        <span>{Math.round(progress)}% 已读</span>
      </div>
    </div>
  );
}

export { ARTICLE_THRESHOLD };
