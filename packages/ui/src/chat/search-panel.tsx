import { useState, useCallback, useRef, useEffect } from 'react';
import { Search, X, Loader2, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';

/**
 * 全局消息搜索面板
 *
 * 搜索所有对话中的消息内容，展示匹配结果，
 * 点击结果可跳转到对应对话。
 */

export interface SearchHit {
  id: string;
  role: string;
  content: string;
  createdAt: string;
  conversationId: string;
  conversationTitle: string;
}

interface SearchPanelProps {
  open: boolean;
  onClose: () => void;
  onSearch: (query: string) => Promise<{ items: SearchHit[]; total: number }>;
  onSelectHit: (conversationId: string) => void;
  className?: string;
  style?: React.CSSProperties;
}

export function SearchPanel({
  open,
  onClose,
  onSearch,
  onSelectHit,
  className,
  style,
}: SearchPanelProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchHit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 打开时自动聚焦
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery('');
      setResults([]);
      setTotal(0);
    }
  }, [open]);

  // 防抖搜索
  const handleQueryChange = useCallback(
    (value: string) => {
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (!value.trim()) {
        setResults([]);
        setTotal(0);
        return;
      }
      debounceRef.current = setTimeout(async () => {
        setLoading(true);
        try {
          const res = await onSearch(value.trim());
          setResults(res.items);
          setTotal(res.total);
        } catch {
          setResults([]);
          setTotal(0);
        } finally {
          setLoading(false);
        }
      }, 300);
    },
    [onSearch],
  );

  // 清理
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // ESC 关闭
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  /** 截取匹配内容的前后片段 */
  function snippet(content: string, q: string, maxLen = 120): string {
    const idx = content.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return content.slice(0, maxLen) + (content.length > maxLen ? '...' : '');
    const start = Math.max(0, idx - 30);
    const end = Math.min(content.length, idx + q.length + 60);
    const pre = start > 0 ? '...' : '';
    const suf = end < content.length ? '...' : '';
    return pre + content.slice(start, end) + suf;
  }

  return (
    <div className={cn('search-panel', className)} style={style}>
      {/* Header */}
      <div
        className="flex items-center gap-2 px-4 py-3 border-b"
        style={{ borderColor: 'oklch(0 0 0 / 0.06)' }}
      >
        <Search className="h-4 w-4 shrink-0" style={{ color: 'oklch(0.58 0.22 265)' }} />
        <input
          ref={inputRef}
          type="text"
          placeholder="搜索所有消息..."
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          className="flex-1 bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground/50"
        />
        {loading && (
          <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'oklch(0.58 0.22 265)' }} />
        )}
        <button className="chat-action-btn" onClick={onClose}>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Results */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {query.trim() && !loading && results.length === 0 && (
          <div className="py-12 text-center text-xs" style={{ color: 'oklch(0.545 0.030 266)' }}>
            未找到匹配的消息
          </div>
        )}

        {results.map((hit) => (
          <button
            key={hit.id}
            className="w-full text-left px-4 py-3 transition-colors duration-150 hover:bg-muted/50 cursor-pointer border-b"
            style={{ borderColor: 'oklch(0 0 0 / 0.04)' }}
            onClick={() => {
              onSelectHit(hit.conversationId);
              onClose();
            }}
          >
            <div className="flex items-center gap-2 mb-1">
              <MessageSquare
                className="h-3 w-3 shrink-0"
                style={{ color: 'oklch(0.58 0.22 265)' }}
              />
              <span
                className="text-xs font-medium truncate"
                style={{ color: 'oklch(0.58 0.22 265)' }}
              >
                {hit.conversationTitle || '新对话'}
              </span>
              <span
                className="text-[10px] ml-auto shrink-0"
                style={{ color: 'oklch(0.545 0.030 266)' }}
              >
                {hit.role === 'user' ? '你' : 'AI'}
              </span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'oklch(0.4 0.02 270)' }}>
              {snippet(hit.content, query)}
            </p>
          </button>
        ))}

        {total > results.length && (
          <div className="py-3 text-center text-xs" style={{ color: 'oklch(0.545 0.030 266)' }}>
            共 {total} 条结果，显示前 {results.length} 条
          </div>
        )}
      </div>
    </div>
  );
}
