import { useState, useEffect } from 'react';
import { Check, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '../lib/utils';
import { highlightCode } from '../lib/shiki-highlighter';
import { LANGUAGE_LABELS } from './markdown-shared';

/** 超过此行数的代码块默认折叠 */
const COLLAPSE_THRESHOLD = 20;

interface CodeBlockProps {
  code: string;
  language?: string;
  className?: string;
}

export function CodeBlock({ code, language, className }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [highlightedHtml, setHighlightedHtml] = useState('');
  const [expanded, setExpanded] = useState(false);

  const langLabel = language ? LANGUAGE_LABELS[language] || language : undefined;
  const lineCount = code.split('\n').length;
  const shouldCollapse = lineCount > COLLAPSE_THRESHOLD;

  useEffect(() => {
    if (!code) return;
    let cancelled = false;

    highlightCode(code, language || '').then((html) => {
      if (cancelled || !html) return;
      setHighlightedHtml(addLineNumbers(html));
    });

    return () => {
      cancelled = true;
    };
  }, [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const codeContent = highlightedHtml ? (
    <div className="chat-code-highlighted" dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
  ) : (
    <div className="chat-code-raw">
      <div className="chat-code-line-numbers">
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <pre className="chat-code-pre">
        <code>{code}</code>
      </pre>
    </div>
  );

  return (
    <div className={cn('chat-code-block my-3', className)}>
      <div className="chat-code-header">
        <div className="flex items-center gap-2">
          <span className="chat-code-dot" />
          <span>{langLabel || 'code'}</span>
          {shouldCollapse && <span className="chat-code-line-count">{lineCount} 行</span>}
        </div>
        <div className="flex items-center gap-2">
          {shouldCollapse && (
            <button onClick={() => setExpanded((v) => !v)} className="chat-code-action">
              {expanded ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  <span>收起</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  <span>展开</span>
                </>
              )}
            </button>
          )}
          <button
            onClick={handleCopy}
            className={cn('chat-code-action', copied && 'chat-code-action-success')}
          >
            {copied ? (
              <>
                <Check className="h-3 w-3" />
                <span>已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>复制</span>
              </>
            )}
          </button>
        </div>
      </div>
      {/* 折叠逻辑：超长代码默认只显示前 COLLAPSE_THRESHOLD 行 */}
      {shouldCollapse && !expanded ? (
        <div className="relative">
          <div className="overflow-hidden" style={{ maxHeight: `${COLLAPSE_THRESHOLD * 1.5}rem` }}>
            {codeContent}
          </div>
          <div className="chat-code-expand-overlay" onClick={() => setExpanded(true)}>
            <span className="chat-code-expand-btn">展开全部 {lineCount} 行</span>
          </div>
        </div>
      ) : (
        codeContent
      )}
    </div>
  );
}

function addLineNumbers(html: string): string {
  return `<style>
    .code-block-lines { counter-reset: line; }
    .code-block-lines .line::before {
      counter-increment: line; content: counter(line);
      display: inline-block; width: 2rem; margin-right: 1rem; text-align: right;
      color: var(--color-text-tertiary, #58627a); user-select: none; flex-shrink: 0;
    }
    .code-block-lines .line { display: block; padding: 0; min-height: 1.5rem; line-height: 1.5rem; }
  </style><div class="code-block-lines">${html.replace(/^<pre[^>]*>/, '').replace(/<\/pre>$/, '')}</div>`;
}

export type { CodeBlockProps };
