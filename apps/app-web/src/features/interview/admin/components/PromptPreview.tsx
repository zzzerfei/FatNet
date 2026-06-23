import { useState } from 'react';
import { usePreviewPrompt } from '../../hooks/useInterviewAdmin';

interface PromptPreviewProps {
  promptId: string | null;
}

const VAR_FIELDS = [
  { name: 'direction', label: '面试方向' },
  { name: 'difficulty', label: '难度等级' },
  { name: 'resume_summary', label: '简历摘要' },
  { name: 'jd', label: '岗位描述' },
  { name: 'knowledge_points', label: '知识点列表' },
];

export function PromptPreview({ promptId }: PromptPreviewProps) {
  const [vars, setVars] = useState<Record<string, string>>({});
  const previewMutation = usePreviewPrompt(promptId);

  const handlePreview = () => {
    previewMutation.mutate(vars);
  };

  const result = previewMutation.data;

  return (
    <div className="rounded-xl border-[1.5px] border-[#E8E8F0] p-4 bg-[#FAFAFF]">
      <h4 className="text-[14px] font-semibold text-[#2D3436] mb-3">变量预览</h4>
      <div className="grid grid-cols-2 gap-3 mb-3">
        {VAR_FIELDS.map((f) => (
          <div key={f.name}>
            <label className="block text-[12px] text-[#636E72] mb-1">{f.label}</label>
            <input
              className="w-full px-3 py-2 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white focus:outline-none focus:border-[#6C5CE7]"
              value={vars[f.name] ?? ''}
              onChange={(e) => setVars((prev) => ({ ...prev, [f.name]: e.target.value }))}
              placeholder={f.label}
            />
          </div>
        ))}
      </div>
      <button
        onClick={handlePreview}
        disabled={!promptId}
        className="px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        预览替换结果
      </button>

      {result && (
        <div className="mt-4 space-y-3">
          {(
            [
              ['人设', result.personaPrompt],
              ['出题', result.questioningPrompt],
              ['追问', result.followupPrompt],
              ['评分', result.scoringPrompt],
              ['结束', result.closingPrompt],
              ['反问', result.reverseAskPrompt],
            ] as const
          ).map(([label, text]) => (
            <div key={label}>
              <div className="text-[12px] font-semibold text-[#6C5CE7] mb-1">{label}</div>
              <div className="text-[13px] text-[#636E72] whitespace-pre-wrap rounded-lg bg-white p-3 border border-[#E8E8F0]">
                {text || '(空)'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
