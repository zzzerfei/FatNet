import { Plus, X } from 'lucide-react';
import type { Project, ItemAnalysis } from '../api/types';
import { SuggestionInlineCard } from './SuggestionInlineCard';
import { MarkdownEditor } from './MarkdownEditor';

interface ProjectsFormProps {
  data: Project[];
  onChange: (index: number, value: Project) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  suggestions?: ItemAnalysis[];
  resumeId?: string;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]';
const labelCls = 'block text-[12px] font-semibold text-[#636E72] mb-1';

export function ProjectsForm({
  data,
  onChange,
  onAdd,
  onRemove,
  suggestions = [],
  resumeId,
}: ProjectsFormProps) {
  const updateHighlight = (projIdx: number, hIdx: number, value: string) => {
    const proj = { ...data[projIdx] };
    const highlights = [...(proj.highlights ?? [])];
    highlights[hIdx] = value;
    proj.highlights = highlights;
    onChange(projIdx, proj);
  };

  const addHighlight = (projIdx: number) => {
    const proj = { ...data[projIdx] };
    proj.highlights = [...(proj.highlights ?? []), ''];
    onChange(projIdx, proj);
  };

  const removeHighlight = (projIdx: number, hIdx: number) => {
    const proj = { ...data[projIdx] };
    proj.highlights = (proj.highlights ?? []).filter((_, i) => i !== hIdx);
    onChange(projIdx, proj);
  };

  return (
    <div className="space-y-2.5">
      {data.map((proj, i) => {
        const itemSuggestions = suggestions.filter(
          (s) => s.section === 'projects' && s.index === i,
        );
        return (
          <div key={i} className="rounded-xl bg-[#FAFAFF] border border-[#E8E8F0] p-4 relative">
            <button
              onClick={() => onRemove(i)}
              className="absolute top-3 right-3 w-6 h-6 rounded-full bg-[rgba(255,118,117,0.1)] text-[#FF7675] flex items-center justify-center hover:bg-[rgba(255,118,117,0.25)] transition-all"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>项目名称</label>
                <input
                  value={proj.name}
                  onChange={(e) => onChange(i, { ...proj, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>角色</label>
                <input
                  value={proj.role}
                  onChange={(e) => onChange(i, { ...proj, role: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>开始时间</label>
                <input
                  value={proj.startDate}
                  onChange={(e) => onChange(i, { ...proj, startDate: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>结束时间</label>
                <input
                  value={proj.endDate}
                  onChange={(e) => onChange(i, { ...proj, endDate: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="mt-3">
              <label className={labelCls}>技术栈</label>
              <input
                value={proj.techStack ?? ''}
                onChange={(e) => onChange(i, { ...proj, techStack: e.target.value })}
                className={inputCls}
                placeholder="Vue2, Express, TypeScript"
              />
            </div>
            <div className="mt-3">
              <label className={labelCls}>项目描述</label>
              <MarkdownEditor
                value={proj.description ?? ''}
                onChange={(v) => onChange(i, { ...proj, description: v })}
                placeholder="描述项目内容，支持 Markdown 格式..."
                minRows={3}
                aiOptimize={
                  resumeId
                    ? { resumeId, section: 'projects', index: i, field: 'description' }
                    : undefined
                }
              />
            </div>
            <div className="mt-3">
              <label className={labelCls}>亮点</label>
              {(proj.highlights ?? []).map((h, j) => (
                <div key={j} className="mb-2 flex items-center gap-2">
                  <input
                    value={h}
                    onChange={(e) => updateHighlight(i, j, e.target.value)}
                    className={inputCls}
                  />
                  <button
                    onClick={() => removeHighlight(i, j)}
                    className="text-[#B2BEC3] hover:text-[#FF7675] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                onClick={() => addHighlight(i)}
                className="flex items-center gap-1 text-[12px] text-[#6C5CE7] font-medium hover:underline"
              >
                <Plus className="w-3 h-3" /> 添加亮点
              </button>
            </div>
            {itemSuggestions.map((s, j) => (
              <SuggestionInlineCard key={j} suggestion={s.suggestion} />
            ))}
          </div>
        );
      })}
      <button
        onClick={onAdd}
        className="w-full flex items-center justify-center gap-1 py-2 border-[1.5px] border-dashed border-[#A29BFE] rounded-lg text-[13px] font-medium text-[#6C5CE7] hover:bg-[rgba(108,92,231,0.04)] hover:border-[#6C5CE7] transition-all"
      >
        <Plus className="w-4 h-4" /> 添加项目经历
      </button>
    </div>
  );
}
