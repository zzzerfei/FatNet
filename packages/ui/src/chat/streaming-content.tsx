import { useMemo, memo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Check, Copy } from 'lucide-react';
import { MermaidChart } from './mermaid-chart';
import {
  LANGUAGE_LABELS,
  extractCodeFromPre,
  PROSE_CLASSES,
  REMARK_PLUGINS,
} from './markdown-shared';

/**
 * 流式内容渲染器 v4 — 增量渲染优化
 *
 * 将内容按段落分割，已完成的段落用 memo 缓存避免重渲染，
 * 只有最后一个未完成段落才动态渲染 ReactMarkdown。
 * 代码块使用轻量样式（不加载 Shiki），流式结束后由 MessageItem 的完整渲染接管。
 */

/** 流式代码块：轻量渲染，显示语言标签 + 复制按钮 + 等宽文本 */
function StreamingCodeBlock({ code, language }: { code: string; language?: string }) {
  const label = language ? LANGUAGE_LABELS[language] || language : 'code';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="sc-block">
      <div className="sc-header">
        <div className="flex items-center gap-2">
          <span className="sc-dot" />
          {label}
        </div>
        <button onClick={handleCopy} className="sc-copy-btn" title="复制代码">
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
      <pre className="sc-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const markdownComponents = {
  a: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { children?: React.ReactNode }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  ),
  pre: ({ children }: { children?: React.ReactNode }) => {
    const extracted = extractCodeFromPre(children);
    if (!extracted) return <pre>{children}</pre>;
    const { language, code } = extracted;
    if (language === 'mermaid') {
      return <MermaidChart code={code} />;
    }
    return <StreamingCodeBlock code={code} language={language} />;
  },
};

/** 已完成段落的缓存渲染（props 不变时跳过重渲染） */
const CachedParagraph = memo(function CachedParagraph({ text }: { text: string }) {
  return (
    <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={markdownComponents}>
      {text}
    </ReactMarkdown>
  );
});

/**
 * 将 Markdown 内容按双换行分段。
 * 最后一段可能未完成（还在流式写入），前面的段落视为已完成。
 */
function splitParagraphs(content: string): { completed: string[]; active: string } {
  // 按双换行分段，但保留代码块内的双换行
  const parts: string[] = [];
  let current = '';
  let inCodeBlock = false;

  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 检测代码块边界
    if (line.trimStart().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
    }

    current += (current ? '\n' : '') + line;

    // 双空行分段（不在代码块内时）
    if (!inCodeBlock && line === '' && i + 1 < lines.length && lines[i + 1] === '') {
      parts.push(current);
      current = '';
      i++; // 跳过第二个空行
    }
  }
  if (current) parts.push(current);

  if (parts.length <= 1) {
    return { completed: [], active: parts[0] || '' };
  }

  return {
    completed: parts.slice(0, -1),
    active: parts[parts.length - 1],
  };
}

/** 检测内容中未闭合的代码块，自动补闭合标签 */
function closeOpenCodeBlocks(text: string): string {
  // 统计 ``` 出现次数（排除行内 code）
  let count = 0;
  for (const line of text.split('\n')) {
    if (line.trimStart().startsWith('```')) {
      count++;
    }
  }
  // 奇数 = 有未闭合的代码块，补一个 ```
  if (count % 2 !== 0) {
    return text + '\n```';
  }
  return text;
}

interface StreamingContentProps {
  content: string;
}

export function StreamingContent({ content }: StreamingContentProps) {
  const { completed, active } = useMemo(() => splitParagraphs(content), [content]);

  // 对活跃段落补闭合代码块，确保 ReactMarkdown 能正确渲染
  const safeActive = useMemo(() => closeOpenCodeBlocks(active), [active]);

  return (
    <>
      <div className={PROSE_CLASSES}>
        {/* 已完成段落：缓存渲染，不会因 active 变化而重渲染 */}
        {completed.map((text, i) => (
          <CachedParagraph key={i} text={text} />
        ))}
        {/* 活跃段落：动态渲染，自动补闭合代码块 */}
        {safeActive && (
          <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={markdownComponents}>
            {safeActive || ' '}
          </ReactMarkdown>
        )}
      </div>
      <span className="chat-cursor" />
    </>
  );
}
