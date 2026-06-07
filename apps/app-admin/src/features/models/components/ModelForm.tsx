import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createModelSchema, updateModelSchema } from "@fatnet/shared-schemas";
import type { ModelConfig, CreateModelInput, UpdateModelInput } from "@fatnet/shared-schemas";
import { z } from "zod";

interface ModelFormProps {
  editingModel: ModelConfig | null;
  isPending: boolean;
  onSubmit: (data: CreateModelInput | UpdateModelInput) => void;
  onCancel: () => void;
}

export function ModelForm({ editingModel, isPending, onSubmit, onCancel }: ModelFormProps) {
  const isEditing = !!editingModel;
  const schema = isEditing ? updateModelSchema : createModelSchema;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      provider: editingModel?.provider ?? "",
      apiKey: "",
      baseUrl: editingModel?.baseUrl ?? "",
      modelName: editingModel?.modelName ?? "",
      isActive: editingModel?.isActive ?? true,
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg rounded-lg bg-background p-6 shadow-lg">
        <h2 className="text-lg font-semibold">
          {isEditing ? "编辑模型配置" : "新建模型配置"}
        </h2>
        <form onSubmit={handleSubmit((data) => onSubmit(data))} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium">Provider</label>
            <input
              {...register("provider")}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              placeholder="openai / deepseek / anthropic"
              disabled={isPending}
            />
            {errors.provider && (
              <p className="mt-1 text-xs text-destructive">{errors.provider.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium">API Key</label>
            <input
              {...register("apiKey")}
              type="password"
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              placeholder={isEditing ? "留空则不修改" : "输入 API Key"}
              disabled={isPending}
            />
            {errors.apiKey && (
              <p className="mt-1 text-xs text-destructive">{errors.apiKey.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium">Base URL</label>
            <input
              {...register("baseUrl")}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              placeholder="https://api.openai.com/v1"
              disabled={isPending}
            />
            {errors.baseUrl && (
              <p className="mt-1 text-xs text-destructive">{errors.baseUrl.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium">模型名称</label>
            <input
              {...register("modelName")}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              placeholder="gpt-4o / deepseek-chat"
              disabled={isPending}
            />
            {errors.modelName && (
              <p className="mt-1 text-xs text-destructive">{errors.modelName.message}</p>
            )}
          </div>

          {isEditing && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                {...register("isActive")}
                className="rounded border-border"
                disabled={isPending}
              />
              <label className="text-sm font-medium">启用</label>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isPending}
              className="rounded-md border border-border px-4 py-2 text-sm"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
            >
              {isPending ? "保存中..." : isEditing ? "保存" : "创建"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}