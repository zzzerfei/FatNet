import { Loader2, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import {
  useResumeTemplatesAdmin,
  useToggleTemplate,
  useDeleteTemplate,
} from '../hooks/useResumeTemplates';
import type { ResumeTemplate } from '../api/types';

interface TemplateListProps {
  onEdit: (template: ResumeTemplate) => void;
}

export function TemplateList({ onEdit }: TemplateListProps) {
  const { data: templates = [], isLoading } = useResumeTemplatesAdmin();
  const toggleMutation = useToggleTemplate();
  const deleteMutation = useDeleteTemplate();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
      </div>
    );
  }

  if (templates.length === 0) {
    return <p className="py-12 text-center text-sm text-gray-400">暂无模板，请点击上方按钮创建</p>;
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-left text-xs text-gray-500">
          <th className="pb-2 pr-4">名称</th>
          <th className="pb-2 pr-4">代码</th>
          <th className="pb-2 pr-4">排序</th>
          <th className="pb-2 pr-4">状态</th>
          <th className="pb-2 pr-4">更新时间</th>
          <th className="pb-2">操作</th>
        </tr>
      </thead>
      <tbody>
        {templates.map((t) => (
          <tr key={t.id} className="border-b last:border-0">
            <td className="py-3 pr-4 font-medium">{t.name}</td>
            <td className="py-3 pr-4 font-mono text-xs text-gray-500">{t.code}</td>
            <td className="py-3 pr-4">{t.sortOrder}</td>
            <td className="py-3 pr-4">
              <button
                onClick={() => toggleMutation.mutate(t.code)}
                className="flex items-center gap-1"
              >
                {t.isActive ? (
                  <ToggleRight className="h-5 w-5 text-green-500" />
                ) : (
                  <ToggleLeft className="h-5 w-5 text-gray-300" />
                )}
                <span className={t.isActive ? 'text-green-600' : 'text-gray-400'}>
                  {t.isActive ? '启用' : '禁用'}
                </span>
              </button>
            </td>
            <td className="py-3 pr-4 text-xs text-gray-400">
              {new Date(t.updatedAt).toLocaleDateString()}
            </td>
            <td className="py-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onEdit(t)}
                  className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-blue-500"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    if (confirm(`确认删除模板「${t.name}」？`)) {
                      deleteMutation.mutate(t.code);
                    }
                  }}
                  className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
