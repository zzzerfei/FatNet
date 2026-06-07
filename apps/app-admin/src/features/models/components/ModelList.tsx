import type { ModelConfig } from "@fatnet/shared-schemas";

interface ModelListProps {
  items: ModelConfig[];
  onEdit: (model: ModelConfig) => void;
  onDelete: (model: ModelConfig) => void;
}

export function ModelList({ items, onEdit, onDelete }: ModelListProps) {
  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          暂无模型配置
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted">
                <th className="px-4 py-3 text-left font-medium">Provider</th>
                <th className="px-4 py-3 text-left font-medium">模型名称</th>
                <th className="px-4 py-3 text-left font-medium">Base URL</th>
                <th className="px-4 py-3 text-left font-medium">API Key</th>
                <th className="px-4 py-3 text-left font-medium">状态</th>
                <th className="px-4 py-3 text-left font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">{item.provider}</td>
                  <td className="px-4 py-3">{item.modelName}</td>
                  <td className="px-4 py-3 max-w-[200px] truncate" title={item.baseUrl}>
                    {item.baseUrl}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{item.apiKeyMasked}</td>
                  <td className="px-4 py-3">
                    {item.isActive ? (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">
                        启用
                      </span>
                    ) : (
                      <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        停用
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onEdit(item)}
                        className="text-sm text-primary hover:underline"
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => onDelete(item)}
                        className="text-sm text-destructive hover:underline"
                      >
                        删除
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}