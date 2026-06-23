import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Palette,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle,
  Circle,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import {
  useResumeTemplatesAdmin,
  useDeleteTemplate,
  useToggleTemplate,
} from '../hooks/useResumeTemplates';
import { TemplateEditor } from '../components/TemplateEditor';
import { AiTemplateGenerator } from '../components/AiTemplateGenerator';
import type { ResumeTemplate } from '../api/types';
import { cn } from '@/lib/utils';

const btnPrimary =
  'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white transition-all duration-200 interview-gradient shadow-[0_2px_8px_rgba(108,92,231,0.25)] hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(108,92,231,0.35)]';
const btnDanger =
  'inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium bg-[rgba(255,118,117,0.1)] text-[#FF7675] transition-all duration-200 hover:bg-[rgba(255,118,117,0.2)]';

/* ── 删除确认弹窗 ── */
function DeleteModal({
  name,
  onConfirm,
  onCancel,
}: {
  name: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onCancel}
    >
      <div
        className="w-[420px] max-w-[90vw] rounded-3xl bg-white p-8 shadow-[0_8px_32px_rgba(108,92,231,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[rgba(255,118,117,0.1)] flex items-center justify-center">
            <Trash2 className="w-6 h-6 text-[#FF7675]" />
          </div>
          <h3 className="text-[18px] font-bold text-[#2D3436] mb-2">确认删除模板？</h3>
          <p className="text-[14px] text-[#B2BEC3]">
            删除「{name}」后无法恢复，使用该模板的简历将回退到默认模板。
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={onCancel}
            className="px-7 py-2.5 rounded-xl text-[14px] font-medium border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="px-7 py-2.5 rounded-xl text-[14px] font-medium bg-[rgba(255,118,117,0.1)] text-[#FF7675] hover:bg-[rgba(255,118,117,0.2)] transition-all"
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── 模板卡片 ── */
function TemplateCard({
  template,
  onEdit,
  onToggle,
  onDelete,
}: {
  template: ResumeTemplate;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      onClick={onEdit}
      className="rounded-2xl overflow-hidden cursor-pointer transition-all duration-250 border-2 border-transparent bg-white shadow-[0_2px_8px_rgba(108,92,231,0.08)] hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(108,92,231,0.16)] hover:border-[#A29BFE] group"
    >
      {/* 缩略图区域 */}
      <div className="w-full h-[240px] bg-gradient-to-br from-[#F8F8FE] to-[#EEEDF5] relative flex items-center justify-center overflow-hidden">
        {template.thumbnailUrl ? (
          <img
            src={template.thumbnailUrl}
            alt={template.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center">
            <Palette className="w-12 h-12 text-[#D5D3E8] mx-auto mb-2" />
            <span className="text-[11px] text-[#B2BEC3]">{template.code}</span>
          </div>
        )}
        {/* 悬停遮罩 */}
        <div className="absolute inset-0 bg-[rgba(108,92,231,0.85)] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <span className="text-white text-[14px] font-medium flex items-center gap-1.5">
            <Pencil className="w-4 h-4" /> 编辑模板
          </span>
        </div>
        {/* 状态标签 */}
        <span
          className={cn(
            'absolute top-2 right-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1',
            template.isActive
              ? 'bg-[rgba(0,184,148,0.15)] text-[#00B894]'
              : 'bg-[rgba(178,190,195,0.15)] text-[#B2BEC3]',
          )}
        >
          {template.isActive ? <CheckCircle className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
          {template.isActive ? '启用' : '停用'}
        </span>
      </div>

      {/* 信息区域 */}
      <div className="px-4 py-3.5">
        <h3 className="text-[15px] font-semibold text-[#2D3436] truncate mb-1">{template.name}</h3>
        <p className="text-[12px] text-[#B2BEC3] mb-3">
          {template.description || '暂无描述'} · 更新于{' '}
          {new Date(template.updatedAt).toLocaleDateString('zh-CN')}
        </p>
        <div className="flex gap-1.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            className={cn(
              'flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-all duration-200',
              template.isActive
                ? 'border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
                : 'border-[#00B894]/30 text-[#00B894] hover:border-[#00B894]',
            )}
          >
            {template.isActive ? '停用' : '启用'}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className={btnDanger}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── 主页面 ── */
export function ResumeTemplatePage() {
  const navigate = useNavigate();
  const { data: templates = [], isLoading } = useResumeTemplatesAdmin();
  const deleteMutation = useDeleteTemplate();
  const toggleMutation = useToggleTemplate();

  // 视图状态：'list' | 'edit' | 'ai'
  const [view, setView] = useState<'list' | 'edit' | 'ai'>('list');
  const [editingTemplate, setEditingTemplate] = useState<ResumeTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResumeTemplate | null>(null);

  const handleEdit = (template: ResumeTemplate) => {
    setEditingTemplate(template);
    setView('edit');
  };

  const handleNew = () => {
    setEditingTemplate(null);
    setView('edit');
  };

  const handleAiGenerate = () => {
    setView('ai');
  };

  const handleAiComplete = (html: string, css: string) => {
    // AI 生成完成后，切换到编辑器并填入生成的内容
    setEditingTemplate(null);
    setView('edit');
    // 通过自定义事件传递 AI 生成的内容给 TemplateEditor
    window.dispatchEvent(new CustomEvent('ai-template-result', { detail: { html, css } }));
  };

  const handleEditorClose = () => {
    setView('list');
    setEditingTemplate(null);
  };

  // 全屏编辑器视图
  if (view === 'edit') {
    return (
      <div className="h-screen">
        <TemplateEditor template={editingTemplate} onClose={handleEditorClose} />
      </div>
    );
  }

  // AI 生成视图
  if (view === 'ai') {
    return (
      <div className="h-screen">
        <AiTemplateGenerator onComplete={handleAiComplete} onCancel={() => setView('list')} />
      </div>
    );
  }

  // 列表视图
  return (
    <div className="min-h-full animate-[pageIn_0.4s_ease]">
      <div className="max-w-[1120px] mx-auto px-6 py-7 pb-16">
        {/* 面包屑 */}
        <div className="flex items-center gap-1 text-[13px] text-[#B2BEC3] mb-5">
          <button
            onClick={() => navigate('/interview/admin')}
            className="text-[#6C5CE7] hover:underline"
          >
            管理后台
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span>简历模板管理</span>
        </div>

        {/* 页面头部 */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-[24px] font-bold text-[#2D3436] flex items-center gap-2">
              <Palette className="w-6 h-6 text-[#6C5CE7]" />
              简历模板管理
            </h1>
            <p className="text-[13px] text-[#B2BEC3] mt-1">
              管理简历渲染模板，支持自定义 HTML/CSS 样式和 AI 生成
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAiGenerate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium border border-[#6C5CE7] text-[#6C5CE7] hover:bg-[rgba(108,92,231,0.05)] transition-all"
            >
              <Sparkles className="w-4 h-4" /> AI 生成模板
            </button>
            <button onClick={handleNew} className={btnPrimary}>
              <Plus className="w-4 h-4" /> 新建模板
            </button>
          </div>
        </div>

        {/* 模板网格 */}
        {isLoading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <Loader2 className="w-6 h-6 animate-spin text-[#6C5CE7]" />
          </div>
        ) : templates.length === 0 ? (
          <div className="text-center py-20">
            <Palette className="w-16 h-16 text-[#E8E8F0] mx-auto mb-4" />
            <p className="text-[14px] text-[#B2BEC3] mb-4">暂无模板，创建你的第一个简历模板</p>
            <button onClick={handleNew} className={btnPrimary}>
              <Plus className="w-4 h-4" /> 新建模板
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {templates.map((tpl) => (
              <TemplateCard
                key={tpl.id}
                template={tpl}
                onEdit={() => handleEdit(tpl)}
                onToggle={() => toggleMutation.mutate(tpl.code)}
                onDelete={() => setDeleteTarget(tpl)}
              />
            ))}
          </div>
        )}
      </div>

      {/* 删除确认弹窗 */}
      {deleteTarget && (
        <DeleteModal
          name={deleteTarget.name}
          onConfirm={() => {
            deleteMutation.mutate(deleteTarget.code);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
