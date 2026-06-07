import { useState, useCallback } from 'react';
import { LoadingSkeleton, ErrorState, EmptyState } from '@fatnet/ui';
import {
  useAppList,
  useCreateApp,
  useUpdateApp,
  useDeleteApp,
} from '../features/apps/hooks/useApps';
import { AppList } from '../features/apps/components/AppList';
import { AppForm } from '../features/apps/components/AppForm';
import type { AppItem } from '../features/apps/api/appsApi';

export function AppsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingApp, setEditingApp] = useState<AppItem | null>(null);

  const { data, isLoading, isError, error, refetch } = useAppList();
  const createMutation = useCreateApp();
  const updateMutation = useUpdateApp();
  const deleteMutation = useDeleteApp();

  const handleCreate = () => {
    setEditingApp(null);
    setShowForm(true);
  };

  const handleEdit = (app: AppItem) => {
    setEditingApp(app);
    setShowForm(true);
  };

  const handleDelete = useCallback(
    async (app: AppItem) => {
      if (!window.confirm(`确定要删除应用「${app.name}」吗？关联提示词也会被删除。`)) return;
      await deleteMutation.mutateAsync(app.id);
    },
    [deleteMutation],
  );

  const handleSubmit = async (formData: { name: string; route: string; description: string }) => {
    if (editingApp) {
      await updateMutation.mutateAsync({ id: editingApp.id, ...formData });
    } else {
      await createMutation.mutateAsync(formData);
    }
    setShowForm(false);
    setEditingApp(null);
  };

  const isFormPending = createMutation.isPending || updateMutation.isPending;

  return (
    <>
      <h1 className="text-xl font-semibold text-foreground">应用管理</h1>
      <p className="mt-1 text-sm text-muted-foreground">管理平台应用和对应角色提示词</p>

      <div className="mt-6">
        <div className="mb-4">
          <button
            onClick={handleCreate}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            + 新建应用
          </button>
        </div>

        {isLoading && <LoadingSkeleton lines={4} />}

        {isError && (
          <ErrorState
            title="加载失败"
            description={(error as Error)?.message ?? '加载应用列表失败'}
            onRetry={() => refetch()}
          />
        )}

        {data && data.items.length === 0 && (
          <EmptyState title="暂无应用" description="点击「新建应用」创建平台应用" />
        )}

        {data && data.items.length > 0 && (
          <AppList
            items={data.items}
            onEdit={handleEdit}
            onDelete={handleDelete}
            deletePending={deleteMutation.isPending ? deleteMutation.variables as string : null}
          />
        )}

        {showForm && (
          <AppForm
            editingApp={editingApp}
            isPending={isFormPending}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingApp(null);
            }}
          />
        )}

        {(createMutation.isError || updateMutation.isError || deleteMutation.isError) && (
          <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {createMutation.error?.message ??
              updateMutation.error?.message ??
              deleteMutation.error?.message ??
              '操作失败'}
          </div>
        )}
      </div>
    </>
  );
}