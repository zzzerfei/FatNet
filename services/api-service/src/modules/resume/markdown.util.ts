import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

// 初始化 DOMPurify（Node.js 环境需要 jsdom）
const jsdomWindow = new JSDOM('').window;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const purify = DOMPurify(jsdomWindow as any);

// 配置 marked
marked.setOptions({
  breaks: true,
  gfm: true,
});

/**
 * 将 Markdown 文本转换为安全的 HTML
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown || typeof markdown !== 'string') return '';
  const rawHtml = marked.parse(markdown) as string;
  return purify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'p',
      'br',
      'hr',
      'ul',
      'ol',
      'li',
      'strong',
      'em',
      'del',
      'code',
      'pre',
      'blockquote',
      'a',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
}

/**
 * 遍历 viewData，将 description 类字段从 Markdown 转换为 HTML
 */
const MARKDOWN_FIELDS = ['description', 'summary'];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function convertMarkdownFields(data: Record<string, any>): Record<string, any> {
  if (!data || typeof data !== 'object') return data;

  const result = { ...data };

  for (const key of Object.keys(result)) {
    const value = result[key];

    // 对象：递归检查
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = convertMarkdownFields(value);
    }

    // 数组：递归处理每个元素
    if (Array.isArray(value)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      result[key] = value.map((item: any) =>
        typeof item === 'object' && item !== null ? convertMarkdownFields(item) : item,
      );
    }

    // 字符串字段：如果是 Markdown 字段，转换
    if (typeof value === 'string' && MARKDOWN_FIELDS.includes(key)) {
      result[key] = markdownToHtml(value);
    }
  }

  return result;
}
