import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  useAdminDirections,
  useCreateDirection,
  useUpdateDirection,
  useDeleteDirection,
  useToggleDirection,
} from '../../hooks/useInterviewAdmin';
import type { InterviewDirection } from '../../api/types';
import { cn } from '@/lib/utils';
import { DirectionForm } from '../components/DirectionForm';

export function DirectionAdminPage() {
  const { data: directions, isLoading } = useAdminDirections();
  const createMutation = useCreateDirection();
  const updateMutation = useUpdateDirection();
  const deleteMutation = useDeleteDirection();
  const toggleMutation = useToggleDirection();

  const [editing, setEditing] = useState<InterviewDirection | null>(null);
  const [showForm, setShowForm] = useState(false);

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">方向管理</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">
            配置面试方向及其知识图谱、评分维度、等级规则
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
          新增方向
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
                方向名称
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-4 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                分类
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-4 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                轮次范围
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
            {directions?.map((dir, idx) => (
              <tr key={dir.id} className={idx % 2 === 1 ? 'bg-[#FAFAFF]' : ''}>
                <td className="px-4 py-3.5 text-[14px] border-b border-[#E8E8F0]">
                  <span className="text-[#6C5CE7] font-semibold">
                    {dir.icon} {dir.name}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-[14px] text-[#636E72] border-b border-[#E8E8F0]">
                  {dir.categoryCode}
                </td>
                <td className="px-4 py-3.5 text-[14px] text-[#636E72] border-b border-[#E8E8F0]">
                  {dir.minRounds}-{dir.maxRounds} 轮
                </td>
                <td className="px-4 py-3.5 border-b border-[#E8E8F0]">
                  <span
                    className={cn(
                      'inline-block px-2.5 py-0.5 rounded-full text-[12px] font-medium',
                      dir.isActive
                        ? 'bg-[rgba(0,184,148,0.1)] text-[#00B894]'
                        : 'bg-[rgba(178,190,195,0.15)] text-[#B2BEC3]',
                    )}
                  >
                    {dir.isActive ? '启用' : '禁用'}
                  </span>
                </td>
                <td className="px-4 py-3.5 border-b border-[#E8E8F0]">
                  <div className="flex gap-1.5 justify-end">
                    <button
                      onClick={() => toggleMutation.mutate(dir.id)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-none cursor-pointer transition-all duration-200"
                      style={{
                        background: dir.isActive ? 'rgba(255,118,117,0.1)' : 'rgba(0,184,148,0.1)',
                        color: dir.isActive ? '#FF7675' : '#00B894',
                      }}
                    >
                      {dir.isActive ? '禁用' : '启用'}
                    </button>
                    <button
                      onClick={() => {
                        setEditing(dir);
                        setShowForm(true);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
                    >
                      <Pencil className="w-3 h-3" />
                      编辑
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(dir.id)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-none cursor-pointer transition-all duration-200"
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
        <DirectionForm
          direction={editing}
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
