import { useState } from 'react';
import { Sparkles, ArrowLeft, Loader2, Wand2, Check } from 'lucide-react';
import { generateTemplate } from '../api/resumeTemplateApi';
import { PreviewPanel } from './PreviewPanel';

const PRESET_PROMPTS = [
  {
    label: '简约专业',
    desc: '干净利落的单栏布局，适合技术岗',
    prompt:
      '简约专业的单栏简历模板，适合技术岗位，使用蓝色主题，排版干净利落，重点突出工作经历和项目经验',
  },
  {
    label: '现代双栏',
    desc: '左侧边栏+右侧内容，信息密度高',
    prompt:
      '现代双栏简历模板，左侧深色边栏展示基本信息和技能，右侧白色区域展示工作经历和项目，使用紫色主题',
  },
  {
    label: '创意设计',
    desc: '独特排版，适合设计/创意岗',
    prompt:
      '创意设计风格的简历模板，独特的排版和视觉元素，适合设计师和创意岗位，使用渐变色和几何装饰元素',
  },
  {
    label: '商务稳重',
    desc: '经典商务风格，适合高管/金融',
    prompt: '商务稳重的经典简历模板，适合高管和金融行业，使用深灰色主题，排版庄重大气',
  },
];

interface AiTemplateGeneratorProps {
  onComplete: (html: string, css: string) => void;
  onCancel: () => void;
}

export function AiTemplateGenerator({ onComplete, onCancel }: AiTemplateGeneratorProps) {
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ html: string; css: string } | null>(null);

  const handleGenerate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await generateTemplate(description);
      setResult({ html: data.htmlTemplate, css: data.cssTemplate });
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleUseResult = () => {
    if (result) {
      onComplete(result.html, result.css);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#1E1E2E]">
      {/* 顶部 */}
      <div className="flex items-center gap-3 px-4 py-2.5 bg-[#181825] border-b border-[#313244]">
        <button
          onClick={onCancel}
          className="flex items-center gap-1 text-[13px] text-[#CDD6F4] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> 返回
        </button>
        <div className="w-px h-5 bg-[#313244]" />
        <Sparkles className="w-4 h-4 text-[#6C5CE7]" />
        <h1 className="text-[14px] font-semibold text-[#CDD6F4]">AI 生成简历模板</h1>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* 左侧：输入区域 */}
        <div className="flex-[3] flex flex-col p-6 overflow-y-auto">
          {/* 预设提示 */}
          <div className="mb-6">
            <h3 className="text-[13px] font-semibold text-[#CDD6F4] mb-3">快速开始</h3>
            <div className="grid grid-cols-2 gap-3">
              {PRESET_PROMPTS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => setDescription(preset.prompt)}
                  className="text-left p-3.5 rounded-xl border border-[#313244] bg-[#181825] hover:border-[#6C5CE7] hover:bg-[rgba(108,92,231,0.05)] transition-all group"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Wand2 className="w-3.5 h-3.5 text-[#6C5CE7]" />
                    <span className="text-[13px] font-medium text-[#CDD6F4] group-hover:text-white">
                      {preset.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6C7086]">{preset.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 自定义描述 */}
          <div className="mb-6">
            <h3 className="text-[13px] font-semibold text-[#CDD6F4] mb-3">描述你想要的模板</h3>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="例如：一个简约的蓝色主题简历模板，单栏布局，适合前端工程师，重点突出项目经验和技术栈..."
              className="w-full h-[160px] px-4 py-3 rounded-xl text-[13px] bg-[#181825] text-[#CDD6F4] border border-[#313244] outline-none focus:border-[#6C5CE7] placeholder:text-[#6C7086] resize-none transition-colors leading-relaxed"
            />
          </div>

          {/* 生成按钮 */}
          <button
            onClick={handleGenerate}
            disabled={loading || !description.trim()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[14px] font-medium text-white bg-[#6C5CE7] hover:bg-[#5A4BD1] disabled:opacity-50 transition-all w-full"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> AI 正在生成模板...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> 生成模板
              </>
            )}
          </button>

          {/* 错误提示 */}
          {error && (
            <div className="mt-4 p-3 rounded-xl bg-[rgba(255,118,117,0.1)] border border-[rgba(255,118,117,0.2)]">
              <p className="text-[13px] text-[#FF7675]">{error}</p>
            </div>
          )}

          {/* 生成结果 */}
          {result && (
            <div className="mt-6 p-4 rounded-xl border border-[#00B894]/30 bg-[rgba(0,184,148,0.05)]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#00B894]" />
                  <span className="text-[13px] font-semibold text-[#00B894]">模板生成成功</span>
                </div>
                <button
                  onClick={handleUseResult}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[12px] font-medium text-white bg-[#6C5CE7] hover:bg-[#5A4BD1] transition-all"
                >
                  <Check className="w-3.5 h-3.5" /> 使用此模板
                </button>
              </div>
              <p className="text-[12px] text-[#6C7086]">
                HTML: {result.html.length} 字符 · CSS: {result.css.length} 字符
              </p>
            </div>
          )}
        </div>

        {/* 右侧：预览区域 */}
        <div className="flex-[2] flex flex-col overflow-hidden border-l border-[#313244]">
          <div className="flex items-center gap-2 px-3 py-2 bg-[#181825] border-b border-[#313244]">
            <Sparkles className="w-3.5 h-3.5 text-[#6C5CE7]" />
            <span className="text-[12px] font-medium text-[#CDD6F4]">预览</span>
          </div>
          <div className="flex-1 bg-[#F8F8FE] overflow-hidden p-4">
            {result ? (
              <div className="w-full h-full flex items-start justify-center">
                <PreviewPanel htmlTemplate={result.html} cssTemplate={result.css} />
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <Sparkles className="w-12 h-12 text-[#D5D3E8] mx-auto mb-3" />
                  <p className="text-[13px] text-[#B2BEC3]">
                    {loading ? 'AI 正在生成模板...' : '描述你想要的模板风格，AI 将为你生成'}
                  </p>
                  {loading && (
                    <Loader2 className="w-6 h-6 animate-spin text-[#6C5CE7] mx-auto mt-4" />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
