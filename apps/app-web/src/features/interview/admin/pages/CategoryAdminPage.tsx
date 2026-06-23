import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  useAdminCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from '../../hooks/useInterviewAdmin';
import type { DirectionCategoryAdmin } from '../../api/types';
import { cn } from '@/lib/utils';
import { inputCls, labelCls } from '../../shared/components/AdminShared';

export function CategoryAdminPage() {
  const { data: categories, isLoading } = useAdminCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">分类管理</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">管理面试方向的分组分类</p>
        </div>
        <button
          onClick={() => {
            if (newCode && newName) {
              createMutation.mutate({ code: newCode, name: newName });
              setNewCode('');
              setNewName('');
            }
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta"
        >
          <Plus className="w-4 h-4" />
          新增分类
        </button>
      </div>

      <div
        className="rounded-2xl p-5 mb-6"
        style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
      >
        <div className="flex gap-3 items-end">
          <div className="w-36">
            <label className={labelCls}>分类代码</label>
            <input
              placeholder="如 technology"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex-1">
            <label className={labelCls}>分类名称</label>
            <input
              placeholder="如 技术面试"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {categories?.map((cat: DirectionCategoryAdmin) => (
          <div
            key={cat.id}
            className="rounded-2xl p-5 border-2 border-transparent transition-all duration-200 hover:border-[#A29BFE]"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[28px]">{cat.icon}</span>
              <div>
                <div className="text-[16px] font-semibold text-[#2D3436]">{cat.name}</div>
                <div className="text-[12px] text-[#B2BEC3]">{cat.code}</div>
              </div>
            </div>
            <div className="text-[13px] text-[#636E72] mb-3">排序 {cat.sortOrder ?? '-'}</div>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  updateMutation.mutate({ id: cat.id, dto: { enabled: !cat.enabled } })
                }
                className={cn(
                  'flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-none cursor-pointer transition-all duration-200',
                  cat.enabled
                    ? 'bg-[rgba(255,118,117,0.1)] text-[#FF7675]'
                    : 'bg-[rgba(0,184,148,0.1)] text-[#00B894]',
                )}
              >
                {cat.enabled ? '禁用' : '启用'}
              </button>
              <button
                onClick={() => deleteMutation.mutate(cat.id)}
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
    </div>
  );
}
