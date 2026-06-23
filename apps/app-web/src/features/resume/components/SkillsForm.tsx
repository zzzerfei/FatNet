import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { SkillGroup, ItemAnalysis } from '../api/types';
import { SuggestionInlineCard } from './SuggestionInlineCard';

interface SkillsFormProps {
  data: SkillGroup[];
  onChange: (index: number, value: SkillGroup) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  suggestions?: ItemAnalysis[];
}

const inputCls =
  'w-full px-3 py-2 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]';
const selectCls = inputCls + ' appearance-none';
const labelCls = 'block text-[12px] font-semibold text-[#636E72] mb-1';
const LEVEL_OPTIONS = ['精通', '熟悉', '了解'];

export function SkillsForm({ data, onChange, onAdd, onRemove, suggestions = [] }: SkillsFormProps) {
  const [inputValues, setInputValues] = useState<Record<number, string>>({});

  const handleKeyDown = (groupIdx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const value = inputValues[groupIdx]?.trim();
      if (!value) return;
      const group = { ...data[groupIdx] };
      group.items = [...group.items, value];
      onChange(groupIdx, group);
      setInputValues((prev) => ({ ...prev, [groupIdx]: '' }));
    }
  };

  const removeItem = (groupIdx: number, itemIdx: number) => {
    const group = { ...data[groupIdx] };
    group.items = group.items.filter((_, i) => i !== itemIdx);
    onChange(groupIdx, group);
  };

  return (
    <div className="space-y-2.5">
      {data.map((group, i) => {
        const itemSuggestions = suggestions.filter((s) => s.section === 'skills' && s.index === i);
        return (
          <div key={i} className="rounded-xl bg-[#FAFAFF] border border-[#E8E8F0] p-4">
            <div className="flex items-center justify-between mb-3">
              <select
                value={group.level}
                onChange={(e) => onChange(i, { ...group, level: e.target.value })}
                className={selectCls + ' w-auto pr-8'}
              >
                {LEVEL_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <button
                onClick={() => onRemove(i)}
                className="w-6 h-6 rounded-full bg-[rgba(255,118,117,0.1)] text-[#FF7675] flex items-center justify-center hover:bg-[rgba(255,118,117,0.25)] transition-all"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {group.items.map((item, j) => (
                <span
                  key={j}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-[rgba(108,92,231,0.08)] text-[#6C5CE7] rounded-full text-[12px] font-medium"
                >
                  {item}
                  <button
                    onClick={() => removeItem(i, j)}
                    className="opacity-60 hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={inputValues[i] ?? ''}
                onChange={(e) => setInputValues((prev) => ({ ...prev, [i]: e.target.value }))}
                onKeyDown={(e) => handleKeyDown(i, e)}
                placeholder="输入技能，回车添加"
                className={inputCls}
              />
              <button
                onClick={() => {
                  const value = inputValues[i]?.trim();
                  if (!value) return;
                  const g = { ...data[i] };
                  g.items = [...g.items, value];
                  onChange(i, g);
                  setInputValues((prev) => ({ ...prev, [i]: '' }));
                }}
                className="px-3 py-2 rounded-lg border-[1.5px] border-[#E8E8F0] text-[12px] font-medium text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all shrink-0"
              >
                添加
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
        <Plus className="w-4 h-4" /> 添加技能组
      </button>
    </div>
  );
}
