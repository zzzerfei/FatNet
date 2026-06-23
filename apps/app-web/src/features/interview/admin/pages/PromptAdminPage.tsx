import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  useAdminPrompts,
  useCreatePrompt,
  useUpdatePrompt,
  useDeletePrompt,
} from '../../hooks/useInterviewAdmin';
import type { PromptTemplate } from '../../api/types';
import { cn } from '@/lib/utils';
import { Modal, FormCard, inputCls, labelCls } from '../../shared/components/AdminShared';

export function PromptAdminPage() {
  const { data: prompts, isLoading } = useAdminPrompts();
  const createMutation = useCreatePrompt();
  const updateMutation = useUpdatePrompt();
  const deleteMutation = useDeletePrompt();
  const [editing, setEditing] = useState<PromptTemplate | null>(null);
  const [showForm, setShowForm] = useState(false);

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">提示词模板</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">
            管理AI面试官的提示词，支持版本管理和A/B测试
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta"
        >
          <Plus className="w-4 h-4" />
          新增模板
        </button>
      </div>

      <div className="space-y-3">
        {prompts?.map((prompt: PromptTemplate) => (
          <div
            key={prompt.id}
            className="rounded-2xl px-6 py-5 flex items-center justify-between transition-all duration-150 hover:shadow-[0_4px_16px_rgba(108,92,231,0.12)]"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[15px] font-semibold text-[#2D3436]">{prompt.name}</span>
                <span
                  className="px-2 py-0.5 rounded-lg text-[11px] font-medium"
                  style={{ background: 'rgba(108,92,231,0.08)', color: '#6C5CE7' }}
                >
                  {prompt.type}
                </span>
                {!prompt.isActive && <span className="text-[12px] text-[#FF7675]">已禁用</span>}
              </div>
              <div className="text-[12px] text-[#B2BEC3] flex gap-4 mb-2">
                <span>版本 v{prompt.version ?? 1}</span>
                <span>
                  更新于{' '}
                  {prompt.updatedAt
                    ? new Date(prompt.updatedAt).toLocaleDateString('zh-CN', {
                        month: 'numeric',
                        day: 'numeric',
                      })
                    : '-'}
                </span>
                {prompt.isActive && <span style={{ color: '#00B894' }}>✓ 激活</span>}
              </div>
              <div className="text-[12px] text-[#B2BEC3] max-w-[500px] truncate font-mono">
                {prompt.content.slice(0, 120)}
                {prompt.content.length > 120 ? '...' : ''}
              </div>
            </div>
            <div className="flex gap-2 ml-4 shrink-0">
              <button
                onClick={() => {
                  setEditing(prompt);
                  setShowForm(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
              >
                <Pencil className="w-3 h-3" />
                编辑
              </button>
              <button
                onClick={() => deleteMutation.mutate(prompt.id)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-none cursor-pointer transition-all duration-200"
                style={{ background: 'rgba(255,118,117,0.1)', color: '#FF7675' }}
              >
                <Trash2 className="w-3 h-3" />
                删除
              </button>
            </div>
          </div>
        ))}
      </div>
      {showForm && (
        <PromptForm
          prompt={editing}
          onSave={(dto) => {
            if (editing) updateMutation.mutate({ id: editing.id, dto });
            else createMutation.mutate(dto);
            setShowForm(false);
          }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

function PromptForm({
  prompt,
  onSave,
  onClose,
}: {
  prompt: PromptTemplate | null;
  onSave: (dto: Partial<PromptTemplate>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    type: prompt?.type || '',
    name: prompt?.name || '',
    content: prompt?.content || '',
  });
  const [fullscreen, setFullscreen] = useState(false);

  return (
    <Modal title={prompt ? '编辑提示词' : '新增提示词'} onClose={onClose} wide>
      <FormCard title="基本信息">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>类型</label>
            <input
              placeholder="如 interview_persona"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>名称</label>
            <input
              placeholder="如 面试官人设"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </FormCard>

      <FormCard title="提示词内容">
        <div className="relative">
          <button
            onClick={() => setFullscreen(!fullscreen)}
            className="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-lg text-[12px] border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
          >
            {fullscreen ? '退出全屏' : '全屏'}
          </button>
          <textarea
            placeholder="提示词内容（支持 {{variable}} 变量）"
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            rows={fullscreen ? 30 : 12}
            className={cn(inputCls, 'font-mono text-[13px] resize-y')}
          />
        </div>
      </FormCard>

      <div className="flex gap-3 mt-2">
        <button
          onClick={() => onSave(form)}
          className="flex-1 py-2.5 rounded-xl text-[14px] font-medium text-white interview-gradient-cta"
        >
          保存
        </button>
        <button
          onClick={onClose}
          className="flex-1 py-2.5 rounded-xl text-[14px] font-medium border-[1.5px] border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
        >
          取消
        </button>
      </div>
    </Modal>
  );
}
