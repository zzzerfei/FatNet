import { useState, useCallback, useRef, useEffect } from 'react';
import { previewMarkdown } from '../api/resumeApi';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minRows?: number;
  /** AI 优化参数 */
  aiOptimize?: {
    resumeId: string;
    section: string;
    index: number | null;
    field: string;
  };
}

/** 简单 diff：逐行对比，标记新增/删除行 */
function simpleDiff(oldText: string, newText: string) {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  const result: { type: 'same' | 'add' | 'remove'; content: string }[] = [];

  // 简单逐行对比
  const maxLen = Math.max(oldLines.length, newLines.length);
  for (let i = 0; i < maxLen; i++) {
    const oldLine = oldLines[i];
    const newLine = newLines[i];
    if (oldLine === newLine) {
      result.push({ type: 'same', content: oldLine ?? '' });
    } else {
      if (oldLine !== undefined) result.push({ type: 'remove', content: oldLine });
      if (newLine !== undefined) result.push({ type: 'add', content: newLine });
    }
  }
  return result;
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = '支持 Markdown 格式...',
  minRows = 4,
  aiOptimize,
}: MarkdownEditorProps) {
  const [previewHtml, setPreviewHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [diffView, setDiffView] = useState<{
    original: string;
    optimized: string;
    diff: ReturnType<typeof simpleDiff>;
  } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 防抖预览
  const updatePreview = useCallback(async (text: string) => {
    if (!text.trim()) {
      setPreviewHtml('');
      return;
    }
    try {
      const html = await previewMarkdown(text);
      setPreviewHtml(html);
    } catch {
      setPreviewHtml('<p style="color:red">预览加载失败</p>');
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (showPreview) updatePreview(value);
    }, 500);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, showPreview, updatePreview]);

  const handleAiOptimize = useCallback(async () => {
    if (!aiOptimize || !value.trim()) return;
    const { optimizeResumeContent } = await import('../api/resumeApi');
    setLoading(true);
    try {
      const optimized = await optimizeResumeContent(aiOptimize.resumeId, {
        section: aiOptimize.section,
        index: aiOptimize.index,
        field: aiOptimize.field,
        content: value,
      });
      if (optimized !== value) {
        const diff = simpleDiff(value, optimized);
        setDiffView({ original: value, optimized, diff });
      } else {
        onChange(optimized);
      }
    } catch {
      // AI 优化失败，静默处理
    } finally {
      setLoading(false);
    }
  }, [aiOptimize, value, onChange]);

  const handleAcceptDiff = useCallback(() => {
    if (diffView) {
      onChange(diffView.optimized);
      setDiffView(null);
    }
  }, [diffView, onChange]);

  const handleRejectDiff = useCallback(() => {
    setDiffView(null);
  }, []);

  // diff 视图
  if (diffView) {
    return (
      <div className="border border-purple-200 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-3 py-1.5 bg-purple-50 border-b border-purple-200 text-xs">
          <span className="font-medium text-purple-700">AI 优化对比</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAcceptDiff}
              className="px-3 py-1 rounded bg-purple-600 text-white hover:bg-purple-700 transition-colors"
            >
              采纳
            </button>
            <button
              type="button"
              onClick={handleRejectDiff}
              className="px-3 py-1 rounded border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
          </div>
        </div>
        <div className="p-2 font-mono text-xs leading-relaxed max-h-[200px] overflow-auto">
          {diffView.diff.map((line, i) => (
            <div
              key={i}
              className={
                line.type === 'add'
                  ? 'bg-green-50 text-green-800'
                  : line.type === 'remove'
                    ? 'bg-red-50 text-red-800 line-through opacity-60'
                    : 'text-gray-600'
              }
            >
              <span className="inline-block w-5 text-right mr-2 text-gray-400 select-none">
                {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
              </span>
              {line.content}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      {/* 工具栏 */}
      <div className="flex items-center gap-1 px-2 py-1 bg-gray-50 border-b border-gray-200 text-xs">
        <button
          type="button"
          onClick={() => setShowPreview(false)}
          className={`px-2 py-1 rounded ${!showPreview ? 'bg-white shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}
        >
          编辑
        </button>
        <button
          type="button"
          onClick={() => {
            setShowPreview(true);
            updatePreview(value);
          }}
          className={`px-2 py-1 rounded ${showPreview ? 'bg-white shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}
        >
          预览
        </button>
        <span className="text-gray-400 mx-1">|</span>
        <span className="text-gray-400">支持 Markdown</span>
        {aiOptimize && (
          <>
            <span className="text-gray-400 mx-1">|</span>
            <button
              type="button"
              onClick={handleAiOptimize}
              disabled={loading || !value.trim()}
              className="px-2 py-1 rounded text-purple-600 hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <svg
                viewBox="0 0 24 24"
                width="12"
                height="12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
              {loading ? '优化中...' : 'AI 优化'}
            </button>
          </>
        )}
      </div>

      {/* 编辑区 / 预览区 */}
      {showPreview ? (
        <div
          className="p-3 min-h-[80px] prose prose-sm max-w-none text-sm"
          dangerouslySetInnerHTML={{
            __html: previewHtml || '<span class="text-gray-400">暂无内容</span>',
          }}
        />
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={minRows}
          className="w-full p-3 text-sm resize-y border-0 focus:outline-none focus:ring-0 font-mono"
        />
      )}
    </div>
  );
}
