import { Lightbulb } from 'lucide-react';
import type { Suggestion } from '../api/types';

interface SuggestionCardProps {
  suggestion: Suggestion;
  onApply?: () => void;
  loading?: boolean;
}

const priorityColors = {
  high: 'text-red-600 bg-red-50',
  medium: 'text-yellow-600 bg-yellow-50',
  low: 'text-blue-600 bg-blue-50',
};

const priorityLabels = {
  high: '高优先',
  medium: '中优先',
  low: '低优先',
};

export function SuggestionCard({ suggestion, onApply, loading }: SuggestionCardProps) {
  return (
    <div className="rounded-lg border bg-white p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Lightbulb className="h-4 w-4 text-yellow-500" />
        <span className="text-sm font-medium text-gray-800">{suggestion.title}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityColors[suggestion.priority]}`}
        >
          {priorityLabels[suggestion.priority]}
        </span>
      </div>
      <p className="text-sm text-gray-600">{suggestion.description}</p>
      {onApply && (
        <button
          onClick={onApply}
          disabled={loading}
          className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? '采纳中...' : '采纳建议'}
        </button>
      )}
    </div>
  );
}
