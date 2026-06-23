import { Plus, X } from 'lucide-react';
import type { Education, ItemAnalysis } from '../api/types';
import { SuggestionInlineCard } from './SuggestionInlineCard';

interface EducationFormProps {
  data: Education[];
  onChange: (index: number, value: Education) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  suggestions?: ItemAnalysis[];
}

const inputCls =
  'w-full px-3 py-2 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]';
const selectCls = inputCls + ' appearance-none';
const labelCls = 'block text-[12px] font-semibold text-[#636E72] mb-1';
const DEGREE_OPTIONS = ['本科', '硕士', '博士', '大专', '高中'];

export function EducationForm({
  data,
  onChange,
  onAdd,
  onRemove,
  suggestions = [],
}: EducationFormProps) {
  return (
    <div className="space-y-2.5">
      {data.map((edu, i) => {
        const itemSuggestions = suggestions.filter(
          (s) => s.section === 'educations' && s.index === i,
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
                <label className={labelCls}>学校</label>
                <input
                  value={edu.school}
                  onChange={(e) => onChange(i, { ...edu, school: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>专业</label>
                <input
                  value={edu.major}
                  onChange={(e) => onChange(i, { ...edu, major: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>学位</label>
                <select
                  value={edu.degree}
                  onChange={(e) => onChange(i, { ...edu, degree: e.target.value })}
                  className={selectCls}
                >
                  {DEGREE_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>GPA（可选）</label>
                <input
                  value={edu.gpa ?? ''}
                  onChange={(e) => onChange(i, { ...edu, gpa: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>开始时间</label>
                <input
                  value={edu.startDate}
                  onChange={(e) => onChange(i, { ...edu, startDate: e.target.value })}
                  className={inputCls}
                  placeholder="2016-09"
                />
              </div>
              <div>
                <label className={labelCls}>结束时间</label>
                <input
                  value={edu.endDate}
                  onChange={(e) => onChange(i, { ...edu, endDate: e.target.value })}
                  className={inputCls}
                  placeholder="2020-06"
                />
              </div>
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
        <Plus className="w-4 h-4" /> 添加教育背景
      </button>
    </div>
  );
}
