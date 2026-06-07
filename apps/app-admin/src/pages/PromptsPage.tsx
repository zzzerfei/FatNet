import { useState, useCallback } from 'react';
import type { PromptTemplate, CreatePromptInput, UpdatePromptInput } from '@fatnet/shared-schemas';
import { LoadingSkeleton, ErrorState, EmptyState } from '@fatnet/ui';
import { PromptList } from '../features/prompts/components/PromptList';
import { PromptForm } from '../features/prompts/components/PromptForm';
import {
  usePromptList,
  useCreatePrompt,
  useUpdatePrompt,
  useDeletePrompt,
} from '../features/prompts/hooks/usePrompts';

export function PromptsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const pageSize = 20;

  const [showForm, setShowForm] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<PromptTemplate | null>(null);

  const { data, isLoading, isError, error } = usePromptList({ page, pageSize, search });
  const createMutation = useCreatePrompt();
  const updateMutation = useUpdatePrompt();
  const deleteMutation = useDeletePrompt();

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleCreate = () => {
    setEditingPrompt(null);
    setShowForm(true);
  };

  const handleEdit = (prompt: PromptTemplate) => {
    setEditingPrompt(prompt);
    setShowForm(true);
  };

  const handleDelete = useCallback(
    async (prompt: PromptTemplate) => {
      if (!window.confirm(`确定要删除模板「${prompt.name}」吗？`)) return;
      try {
        await deleteMutation.mutateAsync(prompt.id);
      } catch {
        // 错误由 mutation 状态自行处理
      }
    },
    [deleteMutation],
  );

  const handleSubmit = async (formData: CreatePromptInput | UpdatePromptInput) => {
    try {
      if (editingPrompt) {
        await updateMutation.mutateAsync({
          id: editingPrompt.id,
          input: formData as UpdatePromptInput,
        });
      } else {
        await createMutation.mutateAsync(formData as CreatePromptInput);
      }
      setShowForm(false);
      setEditingPrompt(null);
    } catch {
      // 错误由 mutation 状态自行处理
    }
  };

  const isFormPending = createMutation.isPending || updateMutation.isPending;

  return (
    <>
      <header className="border-b border-border bg-background px-6 py-4">
        <h1 className="text-xl font-semibold">提示词模板管理</h1>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-6">
        <div className="mb-4">
          <button
            onClick={handleCreate}
            className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            + 新建模板
          </button>
        </div>

        {isLoading && <LoadingSkeleton lines={6} />}

        {isError && (
          <ErrorState
            title="加载失败"
            description={(error as Error)?.message ?? '加载模板列表失败'}
            onRetry={() => window.location.reload()}
          />
        )}

        {data && data.items.length === 0 && (
          <EmptyState title="暂无模板" description="点击「新建模板」创建提示词模板" />
        )}

        {data && data.items.length > 0 && (
          <PromptList
            items={data.items}
            total={data.total}
            page={data.page}
            pageSize={data.pageSize}
            onPageChange={setPage}
            onSearch={handleSearch}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}

        {showForm && (
          <PromptForm
            editingPrompt={editingPrompt}
            isPending={isFormPending}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingPrompt(null);
            }}
          />
        )}

        {(createMutation.isError || updateMutation.isError || deleteMutation.isError) && (
          <div className="mt-4 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {createMutation.error?.message ??
              updateMutation.error?.message ??
              deleteMutation.error?.message ??
              '操作失败'}
          </div>
        )}
      </main>
    </>
  );
}
