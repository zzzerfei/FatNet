import { useQuery } from '@tanstack/react-query';
import { getTemplateList } from '../api/resumeApi';

interface TemplateSelectorProps {
  value: string;
  onChange: (code: string) => void;
}

export function TemplateSelector({ value, onChange }: TemplateSelectorProps) {
  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['resumeTemplates'],
    queryFn: getTemplateList,
  });

  if (isLoading) return <span className="text-xs text-gray-400">加载模板...</span>;

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-md border border-gray-200 px-2 py-1 text-sm"
    >
      {templates.map((t) => (
        <option key={t.code} value={t.code}>
          {t.name}
        </option>
      ))}
    </select>
  );
}
