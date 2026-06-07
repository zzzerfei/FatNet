import type { AppPromptItem } from '../api/appsApi';

interface AppPromptListProps {
  prompts: AppPromptItem[];
  onEdit: (prompt: AppPromptItem) => void;
  onDelete: (promptId: string) => void;
  roleLabel: string;
  deletePending?: string | null;
}

export function AppPromptList({ prompts, onEdit, onDelete, roleLabel, deletePending }: AppPromptListProps) {
  if (prompts.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
        暂无{roleLabel}提示词
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {prompts.map((prompt) => (
        <div
          key={prompt.id}
          className="flex items-start justify-between rounded-lg border border-border bg-accent/20 p-3"
        >
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-foreground">{prompt.name}</div>
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{prompt.content}</p>
          </div>
          <div className="ml-3 flex shrink-0 gap-2">
            <button
              onClick={() => onEdit(prompt)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              编辑
            </button>
            <button
              onClick={() => onDelete(prompt.id)}
              disabled={deletePending === prompt.id}
              className="text-xs text-destructive/70 hover:text-destructive transition-colors"
            >
              删除
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}