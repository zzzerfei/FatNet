import { Copy, Check, ChevronUp, ChevronDown } from 'lucide-react';
import { useState } from 'react';

const VARIABLES = [
  { name: 'basicInfo.name', desc: '姓名' },
  { name: 'basicInfo.title', desc: '职位' },
  { name: 'basicInfo.phone', desc: '电话' },
  { name: 'basicInfo.email', desc: '邮箱' },
  { name: 'basicInfo.city', desc: '城市' },
  { name: 'basicInfo.github', desc: 'GitHub' },
  { name: 'basicInfo.blog', desc: '博客' },
  { name: 'workExperiences', desc: '工作经历数组' },
  { name: 'educations', desc: '教育背景数组' },
  { name: 'skills', desc: '技能数组' },
  { name: 'projects', desc: '项目经历数组' },
  { name: 'certifications', desc: '证书数组' },
  { name: 'customSections', desc: '自定义区块数组' },
];

export function VariableReference() {
  const [copied, setCopied] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const handleCopy = async (name: string) => {
    await navigator.clipboard.writeText(`{{${name}}}`);
    setCopied(name);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="shrink-0 border-t border-[#313244] bg-[#181825]">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-4 py-1.5 text-[12px] font-medium text-[#6C7086] hover:text-[#CDD6F4] transition-colors"
      >
        <span>模板变量参考</span>
        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
      </button>
      {open && (
        <div className="px-4 pb-3 flex flex-wrap gap-1.5">
          {VARIABLES.map((v) => (
            <button
              key={v.name}
              onClick={() => handleCopy(v.name)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-mono bg-[#313244] text-[#89B4FA] hover:bg-[#45475A] transition-colors"
              title={v.desc}
            >
              {`{{${v.name}}}`}
              {copied === v.name ? (
                <Check className="h-3 w-3 text-[#A6E3A1]" />
              ) : (
                <Copy className="h-3 w-3 text-[#6C7086]" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
