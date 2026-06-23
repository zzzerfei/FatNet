import type { BasicInfo, ItemAnalysis } from '../api/types';
import { SuggestionInlineCard } from './SuggestionInlineCard';
import { MarkdownEditor } from './MarkdownEditor';

interface BasicInfoFormProps {
  data: BasicInfo;
  onChange: (field: string, value: string) => void;
  suggestions?: ItemAnalysis[];
  onApplySuggestion?: (field: string, value: string) => void;
  resumeId?: string;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]';
const labelCls = 'block text-[12px] font-semibold text-[#636E72] mb-1';

const FIELDS: { key: string; label: string; type?: string; fullWidth?: boolean }[] = [
  { key: 'name', label: '姓名' },
  { key: 'title', label: '职位' },
  { key: 'phone', label: '电话', type: 'tel' },
  { key: 'email', label: '邮箱', type: 'email' },
  { key: 'city', label: '城市' },
  { key: 'wechat', label: '微信' },
  { key: 'github', label: 'GitHub' },
  { key: 'blog', label: '博客' },
  { key: 'intention', label: '求职意向' },
  { key: 'summary', label: '自我评价', fullWidth: true },
];

export function BasicInfoForm({
  data,
  onChange,
  suggestions = [],
  onApplySuggestion,
  resumeId,
}: BasicInfoFormProps) {
  const getSuggestionsForField = (field: string) =>
    suggestions.filter((s) => s.section === 'basicInfo' && s.suggestion?.includes(field));

  return (
    <div className="grid grid-cols-2 gap-3">
      {FIELDS.map(({ key, label, type, fullWidth }) => (
        <div key={key} className={fullWidth ? 'col-span-2' : ''}>
          <label className={labelCls}>{label}</label>
          {key === 'summary' ? (
            <MarkdownEditor
              value={(data[key] as string) ?? ''}
              onChange={(v) => onChange(key, v)}
              placeholder="自我评价，支持 Markdown 格式..."
              minRows={3}
              aiOptimize={
                resumeId
                  ? { resumeId, section: 'basicInfo', index: null, field: 'summary' }
                  : undefined
              }
            />
          ) : (
            <input
              type={type ?? 'text'}
              value={(data[key] as string) ?? ''}
              onChange={(e) => onChange(key, e.target.value)}
              className={inputCls}
            />
          )}
          {getSuggestionsForField(key).map((s, i) => (
            <SuggestionInlineCard
              key={i}
              suggestion={s.suggestion}
              onApply={onApplySuggestion ? () => onApplySuggestion(key, s.suggestion) : undefined}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
