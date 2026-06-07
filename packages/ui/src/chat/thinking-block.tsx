import { useState, memo } from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';

/**
 * 思考链（Reasoning）折叠展示组件
 *
 * 展示 DeepSeek 等模型的推理过程，默认收起，点击展开。
 * 琥珀色主题区分正文，视觉上明确标识为"思考过程"。
 */

interface ThinkingBlockProps {
  content: string;
  className?: string;
}

function ThinkingBlockBase({ content, className }: ThinkingBlockProps) {
  const [expanded, setExpanded] = useState(false);

  if (!content) return null;

  return (
    <div className={cn('thinking-block', expanded && 'thinking-block-expanded', className)}>
      <button
        className="thinking-block-toggle"
        onClick={() => setExpanded((v) => !v)}
        type="button"
      >
        <Sparkles className="h-3 w-3 shrink-0" />
        <ChevronRight
          className={cn(
            'h-3 w-3 shrink-0 transition-transform duration-200',
            expanded && 'rotate-90',
          )}
        />
        <span className="thinking-block-label">思考过程</span>
        <span className="thinking-block-duration">
          {content.length > 200 ? `${Math.ceil(content.length / 100)}s` : ''}
        </span>
      </button>
      {expanded && <div className="thinking-block-content">{content}</div>}
    </div>
  );
}

export const ThinkingBlock = memo(ThinkingBlockBase);
