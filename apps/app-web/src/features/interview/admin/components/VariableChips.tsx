const BUILTIN_VARS = [
  { name: 'direction', label: '面试方向' },
  { name: 'difficulty', label: '难度等级' },
  { name: 'resume_summary', label: '简历摘要' },
  { name: 'jd', label: '岗位描述' },
  { name: 'knowledge_points', label: '知识点列表' },
];

interface VariableChipsProps {
  onInsert: (variable: string) => void;
}

export function VariableChips({ onInsert }: VariableChipsProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {BUILTIN_VARS.map((v) => (
        <button
          key={v.name}
          onClick={() => onInsert(v.name)}
          className="px-2.5 py-1 rounded-lg text-[12px] font-medium border-[1.5px] border-[#6C5CE7] text-[#6C5CE7] bg-white hover:bg-[rgba(108,92,231,0.06)] cursor-pointer transition-all duration-200"
        >
          {`{{${v.name}}}`}
        </button>
      ))}
    </div>
  );
}
