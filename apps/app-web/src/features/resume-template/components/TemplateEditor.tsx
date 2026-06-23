import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Save, Loader2, Sparkles, Send } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CodeEditor } from './CodeEditor';
import { VariableReference } from './VariableReference';
import { PreviewPanel } from './PreviewPanel';
import {
  getTemplateDetail,
  createTemplate,
  updateTemplate,
  optimizeTemplate,
} from '../api/resumeTemplateApi';
import type { ResumeTemplate, CreateTemplateDto } from '../api/types';

interface TemplateEditorProps {
  template: ResumeTemplate | null; // null = 新建
  onClose: () => void;
}

export function TemplateEditor({ template, onClose }: TemplateEditorProps) {
  const queryClient = useQueryClient();
  const isEdit = !!template;

  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    htmlTemplate: '',
    cssTemplate: '',
    sortOrder: 0,
  });

  // AI 对话栏状态
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDiff, setAiDiff] = useState<{
    originalHtml: string;
    originalCss: string;
    newHtml: string;
    newCss: string;
  } | null>(null);

  const { data: detail } = useQuery({
    queryKey: ['templateDetail', template?.code],
    queryFn: () => {
      const code = template?.code;
      if (!code) throw new Error('Template code is required');
      return getTemplateDetail(code);
    },
    enabled: isEdit && !!template?.code,
  });

  useEffect(() => {
    if (detail) {
      setForm({
        code: detail.code,
        name: detail.name,
        description: detail.description ?? '',
        htmlTemplate: detail.htmlTemplate,
        cssTemplate: detail.cssTemplate,
        sortOrder: detail.sortOrder,
      });
    }
  }, [detail]);

  // 监听 AI 生成结果
  useEffect(() => {
    const handler = (e: Event) => {
      const { html, css } = (e as CustomEvent).detail;
      setForm((f) => ({
        ...f,
        htmlTemplate: html,
        cssTemplate: css,
        name: f.name || 'AI 生成模板',
        code: f.code || `ai-${Date.now()}`,
      }));
    };
    window.addEventListener('ai-template-result', handler);
    return () => window.removeEventListener('ai-template-result', handler);
  }, []);

  // AI 对话：优化模板
  const handleAiOptimize = useCallback(async () => {
    if (!aiInput.trim() || aiLoading) return;
    setAiLoading(true);
    try {
      const code = form.code || template?.code;
      if (!code) return;
      const result = await optimizeTemplate(code, aiInput);
      setAiDiff({
        originalHtml: form.htmlTemplate,
        originalCss: form.cssTemplate,
        newHtml: result.htmlTemplate,
        newCss: result.cssTemplate,
      });
      setAiInput('');
    } catch {
      // 优化失败静默处理
    } finally {
      setAiLoading(false);
    }
  }, [aiInput, aiLoading, form.code, form.htmlTemplate, form.cssTemplate, template?.code]);

  const handleAcceptDiff = useCallback(() => {
    if (aiDiff) {
      setForm((f) => ({
        ...f,
        htmlTemplate: aiDiff.newHtml,
        cssTemplate: aiDiff.newCss,
      }));
      setAiDiff(null);
    }
  }, [aiDiff]);

  const handleRejectDiff = useCallback(() => {
    setAiDiff(null);
  }, []);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (isEdit) {
        return updateTemplate(form.code, {
          name: form.name,
          description: form.description,
          htmlTemplate: form.htmlTemplate,
          cssTemplate: form.cssTemplate,
          sortOrder: form.sortOrder,
        });
      }
      const dto: CreateTemplateDto = {
        code: form.code,
        name: form.name,
        description: form.description,
        htmlTemplate: form.htmlTemplate,
        cssTemplate: form.cssTemplate,
        sortOrder: form.sortOrder,
      };
      return createTemplate(dto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumeTemplatesAdmin'] });
      onClose();
    },
  });

  return (
    <div className="flex h-full flex-col bg-[#1E1E2E]">
      {/* 顶部工具栏 */}
      <div className="flex items-center gap-3 px-4 py-2.5 bg-[#181825] border-b border-[#313244]">
        <button
          onClick={onClose}
          className="flex items-center gap-1 text-[13px] text-[#CDD6F4] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> 返回列表
        </button>
        <div className="w-px h-5 bg-[#313244]" />
        <h1 className="text-[14px] font-semibold text-[#CDD6F4]">
          {isEdit ? `编辑：${template.name}` : '新建模板'}
        </h1>

        <div className="ml-auto flex items-center gap-3">
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="模板名称"
            className="w-[180px] px-3 py-1.5 rounded-lg text-[13px] bg-[#313244] text-[#CDD6F4] border border-[#45475A] outline-none focus:border-[#6C5CE7] placeholder:text-[#6C7086] transition-colors"
          />
          {!isEdit && (
            <input
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="模板代码"
              className="w-[160px] px-3 py-1.5 rounded-lg text-[13px] bg-[#313244] text-[#CDD6F4] border border-[#45475A] outline-none focus:border-[#6C5CE7] placeholder:text-[#6C7086] font-mono transition-colors"
            />
          )}
          <input
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="模板描述"
            className="w-[200px] px-3 py-1.5 rounded-lg text-[13px] bg-[#313244] text-[#CDD6F4] border border-[#45475A] outline-none focus:border-[#6C5CE7] placeholder:text-[#6C7086] transition-colors"
          />
          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !form.name || !form.code}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[13px] font-medium text-white bg-[#6C5CE7] hover:bg-[#5A4BD1] disabled:opacity-50 transition-all"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            保存
          </button>
        </div>
      </div>

      {/* 主体：左侧编辑器 + 右侧预览 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 左侧：代码编辑器 + 变量参考 */}
        <div className="flex flex-[3] flex-col min-h-0 overflow-hidden">
          <CodeEditor
            htmlTemplate={form.htmlTemplate}
            cssTemplate={form.cssTemplate}
            onHtmlChange={(v) => setForm((f) => ({ ...f, htmlTemplate: v }))}
            onCssChange={(v) => setForm((f) => ({ ...f, cssTemplate: v }))}
          />
          <VariableReference />
        </div>

        {/* 右侧：实时预览 */}
        <div className="flex flex-[2] flex-col overflow-hidden border-l border-[#313244]">
          <div className="flex items-center gap-2 px-3 py-2 bg-[#181825] border-b border-[#313244]">
            <Sparkles className="w-3.5 h-3.5 text-[#6C5CE7]" />
            <span className="text-[12px] font-medium text-[#CDD6F4]">实时预览</span>
            <span className="text-[11px] text-[#6C7086] ml-1">代码变更自动刷新</span>
          </div>
          <div className="flex-1 bg-[#F8F8FE] overflow-hidden p-4">
            <div className="w-full h-full flex items-start justify-center">
              <PreviewPanel htmlTemplate={form.htmlTemplate} cssTemplate={form.cssTemplate} />
            </div>
          </div>
        </div>
      </div>

      {/* 底部 AI 对话栏 */}
      <div className="shrink-0 border-t border-[#313244] bg-[#181825]">
        {/* Diff 视图 */}
        {aiDiff && (
          <div className="px-4 py-3 border-b border-[#313244]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-medium text-[#6C5CE7]">AI 优化结果</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAcceptDiff}
                  className="px-3 py-1 rounded text-[12px] bg-[#6C5CE7] text-white hover:bg-[#5A4BD1] transition-colors"
                >
                  采纳
                </button>
                <button
                  type="button"
                  onClick={handleRejectDiff}
                  className="px-3 py-1 rounded text-[12px] border border-[#45475A] text-[#CDD6F4] hover:bg-[#313244] transition-colors"
                >
                  取消
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 max-h-[200px] overflow-auto">
              <div>
                <div className="text-[11px] text-[#6C7086] mb-1">HTML 变更</div>
                <div className="text-[11px] font-mono text-[#A6ADC8] bg-[#1E1E2E] rounded p-2 max-h-[160px] overflow-auto whitespace-pre-wrap">
                  {aiDiff.newHtml !== aiDiff.originalHtml ? (
                    <>
                      <span className="text-[#F38BA8] line-through opacity-60">- 原内容已变更</span>
                      {'\n'}
                      <span className="text-[#A6E3A1]">
                        + 新内容已生成（{aiDiff.newHtml.length} 字符）
                      </span>
                    </>
                  ) : (
                    <span className="text-[#6C7086]">无变更</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6C7086] mb-1">CSS 变更</div>
                <div className="text-[11px] font-mono text-[#A6ADC8] bg-[#1E1E2E] rounded p-2 max-h-[160px] overflow-auto whitespace-pre-wrap">
                  {aiDiff.newCss !== aiDiff.originalCss ? (
                    <>
                      <span className="text-[#F38BA8] line-through opacity-60">- 原样式已变更</span>
                      {'\n'}
                      <span className="text-[#A6E3A1]">
                        + 新样式已生成（{aiDiff.newCss.length} 字符）
                      </span>
                    </>
                  ) : (
                    <span className="text-[#6C7086]">无变更</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        {/* 输入栏 */}
        <div className="flex items-center gap-2 px-4 py-2.5">
          <Sparkles className="w-4 h-4 text-[#6C5CE7] shrink-0" />
          <input
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleAiOptimize();
              }
            }}
            placeholder="输入 AI 指令优化模板，如：将标题改为蓝色、增加间距..."
            className="flex-1 px-3 py-1.5 rounded-lg text-[13px] bg-[#313244] text-[#CDD6F4] border border-[#45475A] outline-none focus:border-[#6C5CE7] placeholder:text-[#6C7086] transition-colors"
            disabled={aiLoading}
          />
          <button
            type="button"
            onClick={handleAiOptimize}
            disabled={aiLoading || !aiInput.trim()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium text-white bg-[#6C5CE7] hover:bg-[#5A4BD1] disabled:opacity-50 transition-all"
          >
            {aiLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {aiLoading ? '处理中...' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}
