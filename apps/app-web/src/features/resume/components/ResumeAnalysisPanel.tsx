import { Loader2, Sparkles, RefreshCw } from 'lucide-react';
import { useAnalysis } from '../hooks/useAnalysis';
import { AnalysisItem } from './AnalysisItem';
import { SuggestionCard } from './SuggestionCard';
import type { ResumeDetail } from '../api/types';

interface ResumeAnalysisPanelProps {
  resume: ResumeDetail;
}

export function ResumeAnalysisPanel({ resume }: ResumeAnalysisPanelProps) {
  const { analysis, isLoading, error, analyze, refetch } = useAnalysis(
    resume.id,
    !!resume.analysis,
  );

  return (
    <div className="flex h-full flex-col">
      {/* 顶部操作栏 */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-blue-500" />
          <h2 className="text-base font-semibold text-gray-800">AI 分析</h2>
        </div>
        <div className="flex items-center gap-2">
          {analysis && (
            <button
              onClick={() => refetch()}
              className="flex items-center gap-1 rounded border px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              刷新
            </button>
          )}
          <button
            onClick={() => analyze()}
            disabled={resume.status === 'PARSING'}
            className="flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            重新分析
          </button>
        </div>
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            <span className="ml-2 text-sm text-gray-500">加载分析结果...</span>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            加载分析结果失败，请重试
          </div>
        )}

        {!isLoading && !error && !analysis && (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <Sparkles className="h-12 w-12 mb-3" />
            <p className="text-sm">分析结果将在解析完成后自动生成</p>
          </div>
        )}

        {analysis && (
          <>
            {/* 总体评分 */}
            {analysis.overallScore != null && (
              <div className="rounded-lg border bg-white p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-600">
                    {analysis.overallScore}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">总体评分</p>
                    {analysis.overallComment && (
                      <p className="text-sm text-gray-500">{analysis.overallComment}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 条目分析 */}
            {analysis.itemAnalyses.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-gray-700">逐条分析</h3>
                {analysis.itemAnalyses.map((item, i) => (
                  <AnalysisItem
                    key={`${item.section}-${item.index}-${i}`}
                    item={item}
                    id={`analysis-${item.section}-${item.index}`}
                  />
                ))}
              </div>
            )}

            {/* 优化建议 */}
            {analysis.suggestions.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-gray-700">优化建议</h3>
                {analysis.suggestions.map((s, i) => (
                  <SuggestionCard key={i} suggestion={s} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
