import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Loader2,
  FileText,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Pencil,
  Play,
  Bot,
  CheckCircle,
  AlertTriangle,
  Lightbulb,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getResumeDetail, reparseResume } from '../api/resumeApi';
import { useResumePreview } from '../hooks/useResumePreview';
import { useAnalysis } from '../hooks/useAnalysis';
import { AnalysisItem } from '../components/AnalysisItem';
import { SuggestionCard } from '../components/SuggestionCard';

export function ResumeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [zoom, setZoom] = useState(100);
  const [reparsing, setReparsing] = useState(false);
  const queryClient = useQueryClient();

  const {
    data: resume,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['resumes', id],
    queryFn: () => getResumeDetail(id as string),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'PARSING' ? 3000 : false;
    },
    refetchOnWindowFocus: (query) => {
      return query.state.data?.status === 'PARSING';
    },
  });

  const [templateCode] = useState('classic');
  const { html: previewHtml, loading: previewLoading } = useResumePreview(id ?? '', templateCode);
  const {
    analysis,
    isLoading: analysisLoading,
    analyze,
    refetch,
  } = useAnalysis(id ?? '', !!resume?.analysis);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6C5CE7]" />
      </div>
    );
  }

  if (error || !resume) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <p className="text-sm text-[#FF7675]">简历加载失败</p>
        <button
          onClick={() => navigate('/interview/resume')}
          className="px-4 py-2 rounded-xl text-[13px] border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
        >
          返回列表
        </button>
      </div>
    );
  }

  const isParsing = resume.status === 'PARSING';
  const isFailed = resume.status === 'FAILED';
  const overallScore = analysis?.overallScore;

  const handleReparse = async () => {
    if (!id || reparsing) return;
    setReparsing(true);
    try {
      await reparseResume(id);
      // 触发轮询刷新
      queryClient.invalidateQueries({ queryKey: ['resumes', id] });
    } catch {
      setReparsing(false);
    }
  };

  // 匹配度圆环参数
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const matchPercent = overallScore ?? 0;
  const matchOffset = circumference - (matchPercent / 100) * circumference;

  return (
    <div className="flex flex-col h-full animate-[pageIn_0.4s_ease]">
      {/* 顶部栏 */}
      <div
        className="flex items-center justify-between px-6 h-14 shrink-0"
        style={{
          background: 'rgba(255,255,255,0.72)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid #E8E8F0',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/interview/resume')}
            className="flex items-center gap-1 text-[14px] text-[#6C5CE7] font-medium hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> 返回
          </button>
          <span className="text-[16px] font-bold text-[#2D3436] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#6C5CE7]" /> {resume.name || '未命名简历'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/interview/resume/${id}/edit`)}
            className="px-4 py-2 rounded-xl text-[13px] font-medium border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all inline-flex items-center gap-1.5"
          >
            <Pencil className="w-3.5 h-3.5" /> 编辑
          </button>
          <button
            onClick={() => navigate('/interview/setup')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient shadow-[0_2px_8px_rgba(108,92,231,0.25)] hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(108,92,231,0.35)] transition-all"
          >
            <Play className="w-3.5 h-3.5" /> 开始面试
          </button>
        </div>
      </div>

      {/* FAILED 状态 */}
      {isFailed && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[rgba(255,118,117,0.1)] flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-[#FF7675]" />
          </div>
          <div className="text-center">
            <p className="text-[16px] font-semibold text-[#2D3436]">简历解析失败</p>
            <p className="mt-1 text-[13px] text-[#B2BEC3]">
              解析过程中遇到问题，您可以尝试重新解析
            </p>
          </div>
          <button
            onClick={handleReparse}
            disabled={reparsing}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-medium text-white interview-gradient shadow-[0_2px_8px_rgba(108,92,231,0.25)] hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(108,92,231,0.35)] transition-all disabled:opacity-50"
          >
            {reparsing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCcw className="w-4 h-4" />
            )}
            {reparsing ? '正在重新解析...' : '重新解析'}
          </button>
        </div>
      )}

      {/* PARSING 状态 */}
      {isParsing && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="flex items-center justify-center gap-2">
            <FileText className="h-8 w-8 animate-pulse text-[#6C5CE7]" />
            <Sparkles className="h-6 w-6 animate-pulse text-[#A29BFE]" />
          </div>
          <div className="text-center">
            <p className="text-[16px] font-semibold text-[#2D3436]">正在解析并分析您的简历</p>
            <p className="mt-1 text-[13px] text-[#B2BEC3]">
              AI 正在提取简历信息并生成分析建议，通常需要 30-60 秒，请耐心等待...
            </p>
          </div>
          <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" />
        </div>
      )}

      {/* 主内容区：左侧60%预览 + 右侧40%分析 */}
      {!isParsing && (
        <div className="flex flex-1 overflow-hidden">
          {/* 左侧：简历预览 */}
          <div className="flex-[0_0_60%] flex flex-col bg-[#EEEDF5] border-r border-[#E8E8F0]">
            {/* 预览工具栏 */}
            <div className="flex items-center justify-between px-5 py-2.5 bg-white border-b border-[#E8E8F0]">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#2D3436]">
                <FileText className="w-4 h-4 text-[#6C5CE7]" /> {resume.name || '未命名简历'}.pdf
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setZoom((z) => Math.max(40, z - 10))}
                  className="w-8 h-8 rounded-lg border-[1.5px] border-[#E8E8F0] bg-white flex items-center justify-center hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[12px] text-[#B2BEC3] min-w-[40px] text-center">{zoom}%</span>
                <button
                  onClick={() => setZoom((z) => Math.min(150, z + 10))}
                  className="w-8 h-8 rounded-lg border-[1.5px] border-[#E8E8F0] bg-white flex items-center justify-center hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button className="w-8 h-8 rounded-lg border-[1.5px] border-[#E8E8F0] bg-white flex items-center justify-center hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all">
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 预览内容 */}
            <div className="flex-1 overflow-auto flex justify-center p-6">
              <div
                className="transition-transform duration-250 ease-in-out"
                style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
              >
                <div className="w-[595px] h-[842px] bg-white shadow-[0_4px_24px_rgba(0,0,0,0.12)] rounded overflow-hidden">
                  {previewLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <Loader2 className="w-5 h-5 animate-spin text-[#6C5CE7]" />
                      <span className="ml-2 text-[13px] text-[#B2BEC3]">加载预览...</span>
                    </div>
                  ) : previewHtml ? (
                    <iframe
                      srcDoc={previewHtml}
                      className="w-full h-full border-0"
                      title="简历预览"
                      sandbox="allow-same-origin"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-[#B2BEC3]">
                      <FileText className="w-16 h-16 mb-3 text-[#E8E8F0]" />
                      <p className="text-[14px]">暂无预览内容</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 右侧：AI 分析面板 */}
          <div className="flex-[0_0_40%] flex flex-col overflow-y-auto bg-[#F8F9FE]">
            {/* 分析头部 */}
            <div className="px-6 py-5 border-b border-[#E8E8F0] bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[18px] font-bold text-[#2D3436] flex items-center gap-2">
                    <Bot className="w-5 h-5 text-[#6C5CE7]" /> AI 简历分析
                  </h2>
                  <p className="text-[13px] text-[#B2BEC3] mt-1">
                    分析时间{' '}
                    {resume.analysis
                      ? new Date(resume.analysis.createdAt).toLocaleDateString('zh-CN')
                      : '-'}
                  </p>
                </div>
                <button
                  onClick={() => analyze()}
                  disabled={isParsing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-white interview-gradient shadow-[0_2px_8px_rgba(108,92,231,0.25)] hover:-translate-y-0.5 transition-all disabled:opacity-50"
                >
                  <RefreshCw className="w-3 h-3" /> 重新分析
                </button>
              </div>
            </div>

            <div className="px-6 py-5 flex-1">
              {analysisLoading && (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-[#6C5CE7]" />
                  <span className="ml-2 text-[13px] text-[#B2BEC3]">加载分析结果...</span>
                </div>
              )}

              {!analysisLoading && !analysis && (
                <div className="flex flex-col items-center justify-center py-12 text-[#B2BEC3]">
                  <Sparkles className="w-12 h-12 mb-3" />
                  <p className="text-[13px]">分析结果将在解析完成后自动生成</p>
                </div>
              )}

              {analysis && (
                <div className="space-y-4">
                  {/* 匹配度圆环 */}
                  {overallScore != null && (
                    <div className="flex items-center gap-6 bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(108,92,231,0.08)]">
                      <div className="w-[100px] h-[100px] relative shrink-0">
                        <svg
                          className="w-full h-full"
                          viewBox="0 0 100 100"
                          style={{ transform: 'rotate(-90deg)' }}
                        >
                          <defs>
                            <linearGradient id="matchGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#6C5CE7" />
                              <stop offset="100%" stopColor="#A29BFE" />
                            </linearGradient>
                          </defs>
                          <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke="#F0F0F8"
                            strokeWidth="8"
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke="url(#matchGrad)"
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={matchOffset}
                            style={{ transition: 'stroke-dashoffset 1.2s ease' }}
                          />
                        </svg>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                          <div className="text-[28px] font-extrabold interview-gradient-text">
                            {overallScore}
                          </div>
                          <div className="text-[10px] text-[#B2BEC3]">匹配度</div>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-[15px] font-semibold text-[#2D3436] mb-1">
                          岗位匹配度 {overallScore}%
                        </h3>
                        <p className="text-[13px] text-[#636E72] leading-relaxed">
                          {analysis.overallComment || '分析完成，请查看下方详细建议。'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 核心优势 */}
                  {analysis.itemAnalyses.filter((a) => a.severity === 'success').length > 0 && (
                    <div className="bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(108,92,231,0.08)]">
                      <h3 className="text-[14px] font-semibold text-[#2D3436] mb-3 flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-[#00B894]" /> 核心优势
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.itemAnalyses
                          .filter((a) => a.severity === 'success')
                          .map((a, i) => (
                            <span
                              key={i}
                              className="px-3.5 py-1 bg-[rgba(0,184,148,0.1)] text-[#00B894] rounded-full text-[12px] font-medium"
                            >
                              {a.suggestion.slice(0, 20)}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* 待提升方向 */}
                  {analysis.itemAnalyses.filter(
                    (a) => a.severity === 'warning' || a.severity === 'error',
                  ).length > 0 && (
                    <div className="bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(108,92,231,0.08)]">
                      <h3 className="text-[14px] font-semibold text-[#2D3436] mb-3 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-[#E17055]" /> 待提升方向
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.itemAnalyses
                          .filter((a) => a.severity === 'warning' || a.severity === 'error')
                          .map((a, i) => (
                            <span
                              key={i}
                              className="px-3.5 py-1 bg-[rgba(253,203,110,0.2)] text-[#E17055] rounded-full text-[12px] font-medium"
                            >
                              {a.suggestion.slice(0, 20)}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* 优化建议 */}
                  {analysis.suggestions.length > 0 && (
                    <div className="bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(108,92,231,0.08)]">
                      <h3 className="text-[14px] font-semibold text-[#2D3436] mb-3 flex items-center gap-1.5">
                        <Lightbulb className="w-4 h-4 text-[#6C5CE7]" /> AI 优化建议
                      </h3>
                      <div className="space-y-3">
                        {analysis.suggestions.map((s, i) => (
                          <SuggestionCard key={i} suggestion={s} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 逐条分析 */}
                  {analysis.itemAnalyses.length > 0 && (
                    <div className="bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(108,92,231,0.08)]">
                      <h3 className="text-[14px] font-semibold text-[#2D3436] mb-3">逐条分析</h3>
                      <div className="space-y-3">
                        {analysis.itemAnalyses.map((item, i) => (
                          <AnalysisItem
                            key={`${item.section}-${item.index}-${i}`}
                            item={item}
                            id={`analysis-${item.section}-${item.index}`}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 开始面试按钮 */}
                  <button
                    onClick={() => navigate('/interview/setup')}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-[15px] font-semibold text-white interview-gradient shadow-[0_4px_16px_rgba(108,92,231,0.3)] hover:-translate-y-0.5 hover:shadow-[0_6px_24px_rgba(108,92,231,0.4)] transition-all"
                  >
                    <Play className="w-5 h-5" /> 基于这份简历开始面试
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
