import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import type { ModelItem } from '@fatnet/shared-schemas';

interface ModelSelectorProps {
  systemModels: ModelItem[];
  personalModels: ModelItem[];
  selectedModelId: string | null;
  onSelect: (id: string) => void;
}

export function ModelSelector({
  systemModels,
  personalModels,
  selectedModelId,
  onSelect,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'personal' | 'system'>('personal');
  const ref = useRef<HTMLDivElement>(null);

  const currentModels = tab === 'system' ? systemModels : personalModels;
  const selectedModel = currentModels.find((m) => m.id === selectedModelId);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const label = selectedModel
    ? selectedModel.displayName || `${selectedModel.provider}/${selectedModel.modelName}`
    : '选择模型';

  return (
    <div className="relative" ref={ref}>
      <button
        className={cn(
          'flex items-center gap-1 px-2 py-1 text-xs rounded border',
          open ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted',
        )}
        onClick={() => setOpen(!open)}
      >
        <span className="max-w-[80px] truncate">{label}</span>
        <ChevronDown className="w-3 h-3" />
      </button>

      {open && (
        <div className="absolute bottom-full right-0 mb-2 w-64 bg-background border rounded-lg shadow-lg z-50">
          <div className="flex border-b">
            <button
              className={cn(
                'flex-1 py-2 text-xs font-medium text-center',
                tab === 'personal'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              onClick={() => setTab('personal')}
            >
              我的模型
            </button>
            <button
              className={cn(
                'flex-1 py-2 text-xs font-medium text-center',
                tab === 'system'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              onClick={() => setTab('system')}
            >
              系统模型
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {currentModels.length === 0 ? (
              <div className="p-3 text-center">
                <p className="text-xs text-muted-foreground">
                  {tab === 'personal' ? '暂未配置个人模型' : '暂无可用的系统模型'}
                </p>
              </div>
            ) : (
              currentModels.map((m) => (
                <button
                  key={m.id}
                  className={cn(
                    'w-full text-left px-3 py-2 text-xs rounded hover:bg-muted flex items-center gap-2',
                    selectedModelId === m.id && 'bg-primary/10 text-primary font-medium',
                  )}
                  onClick={() => {
                    onSelect(m.id);
                    setOpen(false);
                  }}
                >
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full shrink-0',
                      selectedModelId === m.id ? 'bg-primary' : 'bg-muted-foreground/30',
                    )}
                  />
                  <span className="truncate">
                    {m.displayName || `${m.provider}/${m.modelName}`}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
