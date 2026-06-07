import { useState } from 'react';
import { Bot, Cpu, ChevronDown, Check, Eye } from 'lucide-react';
import { cn } from '../lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '../components/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../components/tooltip';
import type { ModelItem } from '@fatnet/shared-schemas';

export interface ModelSelectorProps {
  systemModels: ModelItem[];
  personalModels: ModelItem[];
  selectedModelId: string | null;
  onSelect: (id: string) => void;
  /** 当前选中模型是否支持 Vision */
  supportsVision?: boolean;
}

export function ModelSelector({
  systemModels,
  personalModels,
  selectedModelId,
  onSelect,
  supportsVision,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'personal' | 'system'>(
    personalModels.length > 0 ? 'personal' : 'system',
  );

  const allModels = [...personalModels, ...systemModels];
  const selectedModel = allModels.find((m) => m.id === selectedModelId);
  const label = selectedModel?.displayName || selectedModel?.modelName || '选择模型';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <TooltipProvider delayDuration={400}>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button className="chat-model-selector-trigger cursor-pointer">
                <span className="truncate">{label}</span>
                <ChevronDown className="h-3 w-3 shrink-0" />
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent>切换模型</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <PopoverContent
        className="w-72 p-0 glass-strong rounded-xl overflow-hidden"
        align="end"
        side="top"
      >
        {/* Tab 切换 */}
        {personalModels.length > 0 && systemModels.length > 0 && (
          <div className="flex border-b" style={{ borderColor: 'oklch(0 0 0 / 0.06)' }}>
            <button
              onClick={() => setTab('personal')}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors cursor-pointer',
                tab === 'personal'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Bot className="h-3 w-3" />
              我的模型
            </button>
            <button
              onClick={() => setTab('system')}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors cursor-pointer',
                tab === 'system'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Cpu className="h-3 w-3" />
              系统模型
            </button>
          </div>
        )}

        {/* 模型列表 */}
        <div className="max-h-[280px] overflow-y-auto py-1">
          {(tab === 'personal' ? personalModels : systemModels).map((m) => (
            <button
              key={m.id}
              onClick={() => {
                onSelect(m.id);
                setOpen(false);
              }}
              className={cn(
                'w-full text-left px-3 py-2.5 text-sm flex items-center gap-2.5 transition-colors cursor-pointer',
                selectedModelId === m.id
                  ? 'bg-primary/5 text-primary font-medium'
                  : 'text-foreground hover:bg-muted',
              )}
            >
              {selectedModelId === m.id ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
              ) : (
                <span className="w-3.5 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate">{m.displayName || `${m.provider}/${m.modelName}`}</div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {m.provider} / {m.modelName}
                </div>
              </div>
              {m.supportsVision && <Eye className="h-3 w-3 shrink-0 text-muted-foreground" />}
            </button>
          ))}
        </div>

        {/* Vision 提示 */}
        {supportsVision === false && (
          <div
            className="px-3 py-2 text-[11px] border-t flex items-center gap-1.5"
            style={{
              color: 'oklch(0.769 0.165 70)',
              borderColor: 'oklch(0 0 0 / 0.06)',
            }}
          >
            <Eye className="h-3 w-3" />
            当前模型不支持图片，请切换 Vision 模型
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
