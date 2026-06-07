import { useState, useCallback } from "react";
import type { ModelConfig, CreateModelInput, UpdateModelInput } from "@fatnet/shared-schemas";
import { LoadingSkeleton, ErrorState, EmptyState } from "@fatnet/ui";
import { ModelList } from "../features/models/components/ModelList";
import { ModelForm } from "../features/models/components/ModelForm";
import {
  useModelList,
  useCreateModel,
  useUpdateModel,
  useDeleteModel,
} from "../features/models/hooks/useModels";

export function ModelsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingModel, setEditingModel] = useState<ModelConfig | null>(null);

  const { data, isLoading, isError, error } = useModelList();
  const createMutation = useCreateModel();
  const updateMutation = useUpdateModel();
  const deleteMutation = useDeleteModel();

  const handleCreate = () => {
    setEditingModel(null);
    setShowForm(true);
  };

  const handleEdit = (model: ModelConfig) => {
    setEditingModel(model);
    setShowForm(true);
  };

  const handleDelete = useCallback(
    async (model: ModelConfig) => {
      if (!window.confirm(`确定要删除模型「${model.provider} - ${model.modelName}」吗？`)) return;
      try {
        await deleteMutation.mutateAsync(model.id);
      } catch {
        // 错误由 mutation 状态自行处理
      }
    },
    [deleteMutation],
  );

  const handleSubmit = async (formData: CreateModelInput | UpdateModelInput) => {
    try {
      if (editingModel) {
        await updateMutation.mutateAsync({
          id: editingModel.id,
          input: formData as UpdateModelInput,
        });
      } else {
        await createMutation.mutateAsync(formData as CreateModelInput);
      }
      setShowForm(false);
      setEditingModel(null);
    } catch {
      // 错误由 mutation 状态自行处理
    }
  };

  const isFormPending = createMutation.isPending || updateMutation.isPending;

  return (
    <>
      <header className="border-b border-border bg-background px-6 py-4">
        <h1 className="text-xl font-semibold">模型配置管理</h1>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-6">
        <div className="mb-4">
          <button
            onClick={handleCreate}
            className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            + 新建模型
          </button>
        </div>

        {isLoading && <LoadingSkeleton lines={6} />}

        {isError && (
          <ErrorState
            title="加载失败"
            description={(error as Error)?.message ?? '加载模型列表失败'}
            onRetry={() => window.location.reload()}
          />
        )}

        {data && data.items.length === 0 && (
          <EmptyState title="暂无模型" description="点击「新建模型」添加 AI 模型配置" />
        )}

        {data && data.items.length > 0 && (
          <ModelList
            items={data.items}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}

        {showForm && (
          <ModelForm
            editingModel={editingModel}
            isPending={isFormPending}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingModel(null);
            }}
          />
        )}

        {(createMutation.isError || updateMutation.isError || deleteMutation.isError) && (
          <div className="mt-4 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {createMutation.error?.message ??
              updateMutation.error?.message ??
              deleteMutation.error?.message ??
              "操作失败"}
          </div>
        )}
      </main>
    </>
  );
}