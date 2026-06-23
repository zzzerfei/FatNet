import { useState } from 'react';
import { Circle, AlertTriangle, CheckCircle } from 'lucide-react';
import type { ItemAnalysis } from '../api/types';

interface AnalysisItemProps {
  item: ItemAnalysis;
  id: string;
}

const sectionLabels: Record<string, string> = {
  basic_info: '基本信息',
  work_experiences: '工作经历',
  educations: '教育背景',
  skills: '技能',
  projects: '项目经历',
  certifications: '证书',
  custom_sections: '自定义',
};

const severityIcons = {
  error: <Circle className="h-4 w-4 fill-red-500 text-red-500" />,
  warning: <AlertTriangle className="h-4 w-4 fill-yellow-500 text-yellow-500" />,
  success: <CheckCircle className="h-4 w-4 fill-green-500 text-green-500" />,
};

export function AnalysisItem({ item, id }: AnalysisItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.suggestion);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard API 不可用时忽略
    }
  };

  return (
    <div id={id} className="rounded-lg border bg-white p-4 space-y-2">
      <div className="flex items-center gap-2">
        {severityIcons[item.severity]}
        <span className="text-sm font-medium text-gray-700">
          {sectionLabels[item.section] || item.section}
        </span>
        <span className="text-xs text-gray-400">第 {item.index + 1} 条</span>
      </div>
      {item.problems.length > 0 && (
        <ul className="ml-6 list-disc space-y-1">
          {item.problems.map((p, i) => (
            <li key={i} className="text-sm text-gray-600">
              {p}
            </li>
          ))}
        </ul>
      )}
      {item.suggestion && (
        <div className="ml-6 flex items-start gap-2">
          <span className="text-sm text-blue-600 flex-1">{item.suggestion}</span>
          <button
            onClick={handleCopy}
            className="shrink-0 rounded px-2 py-0.5 text-xs text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            {copied ? '已复制' : '复制'}
          </button>
        </div>
      )}
    </div>
  );
}
