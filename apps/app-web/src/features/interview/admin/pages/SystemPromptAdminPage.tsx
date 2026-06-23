import { useState } from 'react';
import {
  useAdminSystemPrompts,
  useCreateSystemPrompt,
  useUpdateSystemPrompt,
} from '../../hooks/useInterviewAdmin';
import type { SystemPromptTemplateDetail } from '../../api/types';
import { Modal, FormCard } from '../../shared/components/AdminShared';
import { PromptList } from '../components/PromptList';
import { PromptEditor } from '../components/PromptEditor';
import { PromptPreview } from '../components/PromptPreview';

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl text-[14px] border-[1.5px] border-[#E8E8F0] bg-white focus:outline-none focus:border-[#6C5CE7] transition-colors';
const labelCls = 'block text-[13px] font-medium text-[#636E72] mb-1.5';

export function SystemPromptAdminPage() {
  const { data: prompts, isLoading } = useAdminSystemPrompts();
  const createMutation = useCreateSystemPrompt();
  const updateMutation = useUpdateSystemPrompt();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const selectedPrompt = prompts?.find((p) => p.id === selectedId) ?? null;

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  const handleCreate = () => {
    if (!newName.trim()) return;
    createMutation.mutate(
      { name: newName.trim(), status: 'draft' },
      {
        onSuccess: (data) => {
          setSelectedId(data.id);
          setShowAddModal(false);
          setNewName('');
        },
      },
    );
  };

  const handleSave = (id: string, dto: Partial<SystemPromptTemplateDetail>) => {
    updateMutation.mutate({ id, dto });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">系统提示词</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">
            管理 6 分类提示词模板，支持变量占位符替换
          </p>
        </div>
        <button
          onClick={() => setShowPreview(!showPreview)}
          className="px-4 py-2 rounded-xl text-[13px] font-medium border-[1.5px] border-[#6C5CE7] text-[#6C5CE7] bg-white hover:bg-[rgba(108,92,231,0.06)] cursor-pointer transition-all"
        >
          {showPreview ? '隐藏预览' : '变量预览'}
        </button>
      </div>

      <div
        className="rounded-2xl overflow-hidden flex"
        style={{
          background: '#fff',
          boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)',
          minHeight: 500,
        }}
      >
        {/* 左侧列表 */}
        <PromptList
          prompts={prompts}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onAdd={() => setShowAddModal(true)}
        />

        {/* 右侧编辑器 */}
        {selectedPrompt ? (
          <PromptEditor
            prompt={selectedPrompt}
            onSave={handleSave}
            saving={updateMutation.isPending}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-[14px] text-[#B2BEC3]">
            请从左侧选择一个模板
          </div>
        )}
      </div>

      {/* 预览区 */}
      {showPreview && (
        <div className="mt-4">
          <PromptPreview promptId={selectedId} />
        </div>
      )}

      {/* 新增模板 Modal */}
      {showAddModal && (
        <Modal title="新增提示词模板" onClose={() => setShowAddModal(false)}>
          <FormCard title="基本信息">
            <div>
              <label className={labelCls}>模板名称</label>
              <input
                className={inputCls}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="如 默认面试提示词"
              />
            </div>
          </FormCard>
          <div className="flex justify-end gap-3 pt-4">
            <button
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 rounded-xl text-[13px] font-medium border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] cursor-pointer transition-all"
            >
              取消
            </button>
            <button
              onClick={handleCreate}
              disabled={!newName.trim()}
              className="px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta cursor-pointer disabled:opacity-40"
            >
              创建
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
