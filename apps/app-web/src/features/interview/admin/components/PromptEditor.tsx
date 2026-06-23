import { useState, useRef } from 'react';
import { VariableChips } from './VariableChips';
import type { SystemPromptTemplateDetail } from '../../api/types';

const TABS = [
  { key: 'personaPrompt', label: '人设' },
  { key: 'questioningPrompt', label: '出题' },
  { key: 'followupPrompt', label: '追问' },
  { key: 'scoringPrompt', label: '评分' },
  { key: 'closingPrompt', label: '结束' },
  { key: 'reverseAskPrompt', label: '反问' },
] as const;

type PromptField = (typeof TABS)[number]['key'];

interface PromptEditorProps {
  prompt: SystemPromptTemplateDetail;
  onSave: (id: string, dto: Partial<SystemPromptTemplateDetail>) => void;
  saving?: boolean;
}

export function PromptEditor({ prompt, onSave, saving }: PromptEditorProps) {
  const [activeTab, setActiveTab] = useState<PromptField>('personaPrompt');
  const [fields, setFields] = useState<Record<PromptField, string>>({
    personaPrompt: prompt.personaPrompt,
    questioningPrompt: prompt.questioningPrompt,
    followupPrompt: prompt.followupPrompt,
    scoringPrompt: prompt.scoringPrompt,
    closingPrompt: prompt.closingPrompt,
    reverseAskPrompt: prompt.reverseAskPrompt,
  });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleInsert = (variable: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const text = fields[activeTab];
    const inserted = `{{${variable}}}`;
    const newText = text.slice(0, start) + inserted + text.slice(end);
    setFields((prev) => ({ ...prev, [activeTab]: newText }));
    setTimeout(() => {
      ta.focus();
      ta.setSelectionRange(start + inserted.length, start + inserted.length);
    }, 0);
  };

  const handleSave = () => {
    onSave(prompt.id, fields);
  };

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Tab 栏 */}
      <div className="flex border-b border-[#E8E8F0] px-4">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-[13px] font-medium border-b-[2px] transition-all cursor-pointer ${
              activeTab === tab.key
                ? 'text-[#6C5CE7] border-b-[#6C5CE7]'
                : 'text-[#636E72] border-b-transparent hover:text-[#2D3436]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 变量插入 */}
      <div className="px-4 py-2 border-b border-[#E8E8F0]">
        <div className="text-[12px] text-[#B2BEC3] mb-1.5">插入变量</div>
        <VariableChips onInsert={handleInsert} />
      </div>

      {/* 编辑区 */}
      <div className="flex-1 p-4 overflow-y-auto">
        <textarea
          ref={textareaRef}
          className="w-full h-full min-h-[300px] px-4 py-3 rounded-xl text-[14px] leading-relaxed border-[1.5px] border-[#E8E8F0] bg-white focus:outline-none focus:border-[#6C5CE7] resize-y"
          value={fields[activeTab]}
          onChange={(e) =>
            setFields((prev) => ({ ...prev, [activeTab]: e.target.value }))
          }
          placeholder={`请输入${TABS.find((t) => t.key === activeTab)?.label}提示词...`}
        />
      </div>

      {/* 保存按钮 */}
      <div className="px-4 py-3 border-t border-[#E8E8F0] flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {saving ? '保存中...' : '保存'}
        </button>
      </div>
    </div>
  );
}
