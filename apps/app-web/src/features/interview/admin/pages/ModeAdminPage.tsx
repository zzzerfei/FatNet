import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  useAdminModes,
  useCreateMode,
  useUpdateMode,
  useDeleteMode,
} from '../../hooks/useInterviewAdmin';
import type { InterviewMode } from '../../api/types';
import { cn } from '@/lib/utils';
import { ModeForm } from '../components/ModeForm';

export function ModeAdminPage() {
  const { data: modes, isLoading } = useAdminModes();
  const createMutation = useCreateMode();
  const updateMutation = useUpdateMode();
  const deleteMutation = useDeleteMode();

  const [editing, setEditing] = useState<InterviewMode | null>(null);
  const [showForm, setShowForm] = useState(false);

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">面试模式</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">管理面试模式，配置时长范围与关联模板</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta"
        >
          <Plus className="w-4 h-4" />
          新增模式
        </button>
      </div>

      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
      >
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-4 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                模式名称
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-4 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                适用方向
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-4 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                时长范围
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-4 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                关联模板
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-4 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                状态
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-4 py-3 text-right border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {modes?.map((mode, idx) => (
              <tr key={mode.id} className={idx % 2 === 1 ? 'bg-[#FAFAFF]' : ''}>
                <td className="px-4 py-3.5 text-[14px] border-b border-[#E8E8F0]">
                  <span className="text-[#6C5CE7] font-semibold">{mode.name}</span>
                  {mode.isDefault && (
                    <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-[rgba(108,92,231,0.1)] text-[#6C5CE7]">
                      内置
                    </span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-[14px] text-[#636E72] border-b border-[#E8E8F0]">
                  {mode.directions
                    ?.map((d) => d.direction?.name)
                    .filter(Boolean)
                    .join('、') || '-'}
                </td>
                <td className="px-4 py-3.5 text-[14px] text-[#636E72] border-b border-[#E8E8F0]">
                  {mode.durationMin}-{mode.durationMax} 分钟
                </td>
                <td className="px-4 py-3.5 text-[14px] text-[#636E72] border-b border-[#E8E8F0]">
                  {mode.promptTemplate?.name || '-'}
                </td>
                <td className="px-4 py-3.5 border-b border-[#E8E8F0]">
                  <span
                    className={cn(
                      'inline-block px-2.5 py-0.5 rounded-full text-[12px] font-medium',
                      mode.status === 'active'
                        ? 'bg-[rgba(0,184,148,0.1)] text-[#00B894]'
                        : 'bg-[rgba(178,190,195,0.15)] text-[#B2BEC3]',
                    )}
                  >
                    {mode.status === 'active' ? '启用' : '草稿'}
                  </span>
                </td>
                <td className="px-4 py-3.5 border-b border-[#E8E8F0]">
                  <div className="flex gap-1.5 justify-end">
                    <button
                      onClick={() => {
                        setEditing(mode);
                        setShowForm(true);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
                    >
                      <Pencil className="w-3 h-3" />
                      编辑
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(mode.id)}
                      disabled={mode.isDefault}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-none cursor-pointer transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{ background: 'rgba(255,118,117,0.1)', color: '#FF7675' }}
                    >
                      <Trash2 className="w-3 h-3" />
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <ModeForm
          mode={editing}
          onSave={(dto) => {
            if (editing) updateMutation.mutate({ id: editing.id, dto });
            else createMutation.mutate(dto as Parameters<typeof createMutation.mutate>[0]);
            setShowForm(false);
          }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}
