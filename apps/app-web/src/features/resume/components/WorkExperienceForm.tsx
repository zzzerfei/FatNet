import { useState } from 'react';
import { ChevronDown, Plus, X } from 'lucide-react';
import type { WorkExperience, ItemAnalysis } from '../api/types';
import { SuggestionInlineCard } from './SuggestionInlineCard';
import { MarkdownEditor } from './MarkdownEditor';
import { cn } from '@/lib/utils';

interface WorkExperienceFormProps {
  data: WorkExperience[];
  onChange: (index: number, value: WorkExperience) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  suggestions?: ItemAnalysis[];
  resumeId?: string;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]';
const labelCls = 'block text-[12px] font-semibold text-[#636E72] mb-1';

export function WorkExperienceForm({
  data,
  onChange,
  onAdd,
  onRemove,
  suggestions = [],
  resumeId,
}: WorkExperienceFormProps) {
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ 0: true });

  const toggleExpand = (i: number) => setExpanded((prev) => ({ ...prev, [i]: !prev[i] }));

  const updateHighlight = (expIdx: number, hIdx: number, value: string) => {
    const exp = { ...data[expIdx] };
    const highlights = [...(exp.highlights ?? [])];
    highlights[hIdx] = value;
    exp.highlights = highlights;
    onChange(expIdx, exp);
  };

  const addHighlight = (expIdx: number) => {
    const exp = { ...data[expIdx] };
    exp.highlights = [...(exp.highlights ?? []), ''];
    onChange(expIdx, exp);
  };

  const removeHighlight = (expIdx: number, hIdx: number) => {
    const exp = { ...data[expIdx] };
    exp.highlights = (exp.highlights ?? []).filter((_, i) => i !== hIdx);
    onChange(expIdx, exp);
  };

  return (
    <div className="space-y-2.5">
      {data.map((exp, i) => {
        const isExpanded = expanded[i] !== false;
        const itemSuggestions = suggestions.filter(
          (s) => s.section === 'workExperiences' && s.index === i,
        );
        return (
          <div
            key={i}
            className="rounded-xl bg-[#FAFAFF] border border-[#E8E8F0] overflow-hidden relative"
          >
            <button
              onClick={() => toggleExpand(i)}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-[rgba(108,92,231,0.03)] transition-colors"
            >
              <span className="flex items-center gap-2 text-[13px]">
                <ChevronDown
                  className={cn(
                    'w-3.5 h-3.5 text-[#B2BEC3] transition-transform',
                    !isExpanded && '-rotate-90',
                  )}
                />
                <span className="font-semibold text-[#2D3436]">{exp.company || '未填写公司'}</span>
                {exp.position && <span className="text-[#B2BEC3]">- {exp.position}</span>}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(i);
                }}
                className="w-6 h-6 rounded-full bg-[rgba(255,118,117,0.1)] text-[#FF7675] flex items-center justify-center hover:bg-[rgba(255,118,117,0.25)] transition-all"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </button>
            {isExpanded && (
              <div className="px-4 pb-4 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>公司</label>
                    <input
                      value={exp.company}
                      onChange={(e) => onChange(i, { ...exp, company: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>职位</label>
                    <input
                      value={exp.position}
                      onChange={(e) => onChange(i, { ...exp, position: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>开始时间</label>
                    <input
                      value={exp.startDate}
                      onChange={(e) => onChange(i, { ...exp, startDate: e.target.value })}
                      className={inputCls}
                      placeholder="2020-01"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>结束时间</label>
                    <input
                      value={exp.endDate}
                      onChange={(e) => onChange(i, { ...exp, endDate: e.target.value })}
                      className={inputCls}
                      placeholder="2023-06"
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <label className={labelCls}>工作描述</label>
                  <MarkdownEditor
                    value={exp.description ?? ''}
                    onChange={(v) => onChange(i, { ...exp, description: v })}
                    placeholder="描述工作内容，支持 Markdown 格式..."
                    minRows={3}
                    aiOptimize={
                      resumeId
                        ? { resumeId, section: 'workExperiences', index: i, field: 'description' }
                        : undefined
                    }
                  />
                </div>
                <div className="mt-3">
                  <label className={labelCls}>亮点</label>
                  {(exp.highlights ?? []).map((h, j) => (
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
            )}
          </div>
        );
      })}
      <button
        onClick={onAdd}
        className="w-full flex items-center justify-center gap-1 py-2 border-[1.5px] border-dashed border-[#A29BFE] rounded-lg text-[13px] font-medium text-[#6C5CE7] hover:bg-[rgba(108,92,231,0.04)] hover:border-[#6C5CE7] transition-all"
      >
        <Plus className="w-4 h-4" /> 添加工作经历
      </button>
    </div>
  );
}
