import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface SuggestionInlineCardProps {
  suggestion: string;
  onApply?: () => void;
}

export function SuggestionInlineCard({ suggestion, onApply }: SuggestionInlineCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(suggestion);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-amber-800">{suggestion}</p>
        <div className="flex shrink-0 gap-1">
          {onApply && (
            <button
              onClick={onApply}
              className="rounded px-2 py-0.5 text-xs font-medium text-amber-700 hover:bg-amber-100"
            >
              <Check className="inline h-3 w-3" /> 采纳
            </button>
          )}
          <button
            onClick={handleCopy}
            className="rounded px-2 py-0.5 text-xs text-amber-600 hover:bg-amber-100"
          >
            <Copy className="inline h-3 w-3" /> {copied ? '已复制' : '复制'}
          </button>
        </div>
      </div>
    </div>
  );
}
