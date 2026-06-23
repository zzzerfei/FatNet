import type { SystemPromptTemplateDetail } from '../../api/types';
import { cn } from '@/lib/utils';

interface PromptListProps {
  prompts: SystemPromptTemplateDetail[] | undefined;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
}

export function PromptList({ prompts, selectedId, onSelect, onAdd }: PromptListProps) {
  return (
    <div className="w-[260px] shrink-0 border-r border-[#E8E8F0] flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#E8E8F0]">
        <span className="text-[14px] font-semibold text-[#2D3436]">模板列表</span>
        <button
          onClick={onAdd}
          className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-white interview-gradient-cta cursor-pointer"
        >
          新增
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {prompts?.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            className={cn(
              'w-full text-left px-4 py-3 border-b border-[#E8E8F0] cursor-pointer transition-all duration-150',
              selectedId === p.id
                ? 'bg-[rgba(108,92,231,0.08)] border-l-[3px] border-l-[#6C5CE7]'
                : 'hover:bg-[rgba(108,92,231,0.04)] border-l-[3px] border-l-transparent',
            )}
          >
            <div className="text-[14px] font-medium text-[#2D3436]">{p.name}</div>
            <div className="flex items-center gap-2 mt-1">
              {p.directions && p.directions.length > 0 && (
                <span className="text-[11px] text-[#6C5CE7] bg-[rgba(108,92,231,0.08)] px-1.5 py-0.5 rounded">
                  {p.directions.length} 方向
                </span>
              )}
              <span
                className={cn(
                  'text-[11px] px-1.5 py-0.5 rounded',
                  p.status === 'active'
                    ? 'bg-[rgba(0,184,148,0.1)] text-[#00B894]'
                    : 'bg-[rgba(178,190,195,0.15)] text-[#B2BEC3]',
                )}
              >
                {p.status === 'active' ? '启用' : '草稿'}
              </span>
              {p.isDefault && (
                <span className="text-[11px] bg-[rgba(108,92,231,0.1)] text-[#6C5CE7] px-1.5 py-0.5 rounded">
                  默认
                </span>
              )}
            </div>
          </button>
        ))}
        {(!prompts || prompts.length === 0) && (
          <div className="text-center py-8 text-[13px] text-[#B2BEC3]">暂无模板</div>
        )}
      </div>
    </div>
  );
}
