import React from 'react';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from './code-block';
import { MermaidChart } from './mermaid-chart';

/**
 * 共享的 Markdown 渲染配置
 *
 * MessageItem / ArticlePanel / StreamingContent 三处使用，
 * 抽取到这里避免重复定义。
 */

/** 语言标签映射（CodeBlock 和 StreamingCodeBlock 共用） */
export const LANGUAGE_LABELS: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  jsx: 'JSX',
  py: 'Python',
  rs: 'Rust',
  go: 'Go',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
  cs: 'C#',
  rb: 'Ruby',
  php: 'PHP',
  swift: 'Swift',
  kt: 'Kotlin',
  sql: 'SQL',
  sh: 'Shell',
  bash: 'Bash',
  yaml: 'YAML',
  yml: 'YAML',
  json: 'JSON',
  xml: 'XML',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  md: 'Markdown',
  dockerfile: 'Dockerfile',
  graphql: 'GraphQL',
};

/** 从 code 子元素中提取语言和代码文本 */
export function extractCodeFromPre(
  children: React.ReactNode,
): { language?: string; code: string } | null {
  const child = children as React.ReactElement<Record<string, unknown>> | undefined;
  if (!child?.props?.className) return null;
  const langMatch = (child.props.className as string).match(/language-(\w+)/);
  const code = typeof child.props.children === 'string' ? child.props.children : '';
  return { language: langMatch?.[1], code };
}

/** 共享的 prose 样式类名 */
export const PROSE_CLASSES = `prose prose-sm max-w-none break-words
  prose-headings:font-heading prose-headings:tracking-tight
  prose-code:before:content-none prose-code:after:content-none
  prose-code:bg-muted/60 prose-code:px-1.5 prose-code:py-0.5
  prose-code:rounded-md prose-code:text-[0.85em]
  prose-pre:bg-transparent prose-pre:border-0
  prose-pre:p-0 prose-pre:m-0 prose-pre:shadow-none
  prose-a:text-primary prose-a:no-underline hover:prose-a:underline
  prose-blockquote:border-l-primary
  prose-blockquote:bg-muted/30
  prose-blockquote:rounded-r-lg prose-blockquote:py-1 prose-blockquote:pr-3
  text-foreground`;

/** 共享的 ReactMarkdown components（完整版：CodeBlock + Mermaid） */
export function getMarkdownComponents() {
  return {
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
      if (language === 'mermaid') return <MermaidChart code={code} />;
      return <CodeBlock code={code} language={language} />;
    },
  };
}

/** 共享的 remarkGfm 插件列表 */
export const REMARK_PLUGINS = [remarkGfm];
