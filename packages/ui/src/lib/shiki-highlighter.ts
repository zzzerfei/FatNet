/**
 * Shiki 全局 Highlighter 单例
 *
 * 避免每个 CodeBlock 组件都动态 import('shiki') + createHighlighter，
 * 共享同一个实例，首次使用时懒加载初始化。
 */
import type { Highlighter } from 'shiki';

let highlighterPromise: Promise<Highlighter> | null = null;

export function getShikiHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = import('shiki').then(async ({ createHighlighter }) => {
      const highlighter = await createHighlighter({
        themes: ['github-light', 'github-dark'],
        langs: [
          'typescript', 'tsx', 'javascript', 'jsx',
          'python', 'rust', 'go', 'java', 'c', 'cpp', 'csharp',
          'ruby', 'php', 'swift', 'kotlin', 'sql',
          'bash', 'shell', 'yaml', 'json', 'xml', 'html', 'css', 'scss',
          'markdown', 'dockerfile', 'graphql',
        ],
      });
      return highlighter;
    });
  }
  return highlighterPromise;
}

/**
 * 使用共享 highlighter 进行代码高亮
 *
 * @returns 高亮后的 HTML 字符串，失败时返回 null
 */
export async function highlightCode(
  code: string,
  language: string,
): Promise<string | null> {
  try {
    const highlighter = await getShikiHighlighter();
    const loadedLangs = highlighter.getLoadedLanguages();
    const lang = loadedLangs.includes(language) ? language : undefined;

    const html = highlighter.codeToHtml(code, {
      lang: lang ?? 'text',
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
    });
    return html;
  } catch {
    return null;
  }
}
