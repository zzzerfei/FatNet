import { useState } from "react";
import type { PromptTemplate } from "@fatnet/shared-schemas";

interface PromptListProps {
  items: PromptTemplate[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onSearch: (search: string) => void;
  onEdit: (prompt: PromptTemplate) => void;
  onDelete: (prompt: PromptTemplate) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  general: "通用",
  code: "代码",
  writing: "写作",
  analysis: "分析",
};

export function PromptList({
  items,
  total,
  page,
  pageSize,
  onPageChange,
  onSearch,
  onEdit,
  onDelete,
}: PromptListProps) {
  const [searchInput, setSearchInput] = useState("");
  const totalPages = Math.ceil(total / pageSize);

  const handleSearch = () => {
    onSearch(searchInput);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <input
          type="text"
          placeholder="搜索模板名称..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <button
          onClick={handleSearch}
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          搜索
        </button>
      </div>

      {items.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          暂无提示词模板
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted">
                  <th className="px-4 py-3 text-left font-medium">名称</th>
                  <th className="px-4 py-3 text-left font-medium">分类</th>
                  <th className="px-4 py-3 text-left font-medium">系统</th>
                  <th className="px-4 py-3 text-left font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">{item.name}</td>
                    <td className="px-4 py-3">
                      {CATEGORY_LABELS[item.category] ?? item.category}
                    </td>
                    <td className="px-4 py-3">
                      {item.isSystem ? (
                        <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          系统
                        </span>
                      ) : (
                        <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          自定义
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
                        {!item.isSystem && (
                          <button
                            onClick={() => onDelete(item)}
                            className="text-sm text-destructive hover:underline"
                          >
                            删除
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-1">
              <button
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                className="rounded-md border border-border px-3 py-1 text-sm disabled:opacity-50"
              >
                上一页
              </button>
              <span className="px-2 text-sm text-muted-foreground">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                className="rounded-md border border-border px-3 py-1 text-sm disabled:opacity-50"
              >
                下一页
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}