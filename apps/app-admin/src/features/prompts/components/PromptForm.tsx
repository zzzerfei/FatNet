import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createPromptSchema, updatePromptSchema } from "@fatnet/shared-schemas";
import type { PromptTemplate, CreatePromptInput, UpdatePromptInput } from "@fatnet/shared-schemas";
import { z } from "zod";

interface PromptFormProps {
  editingPrompt: PromptTemplate | null;
  isPending: boolean;
  onSubmit: (data: CreatePromptInput | UpdatePromptInput) => void;
  onCancel: () => void;
}

const CATEGORIES = [
  { value: "general", label: "通用" },
  { value: "code", label: "代码" },
  { value: "writing", label: "写作" },
  { value: "analysis", label: "分析" },
];

export function PromptForm({ editingPrompt, isPending, onSubmit, onCancel }: PromptFormProps) {
  const isEditing = !!editingPrompt;
  const schema = isEditing ? updatePromptSchema : createPromptSchema;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: editingPrompt?.name ?? "",
      content: editingPrompt?.content ?? "",
      category: editingPrompt?.category ?? "general",
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg rounded-lg bg-background p-6 shadow-lg">
        <h2 className="text-lg font-semibold">
          {isEditing ? "编辑提示词模板" : "新建提示词模板"}
        </h2>
        <form onSubmit={handleSubmit((data) => onSubmit(data))} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium">名称</label>
            <input
              {...register("name")}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              placeholder="输入模板名称"
              disabled={isPending}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium">分类</label>
            <select
              {...register("category")}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              disabled={isPending}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium">内容</label>
            <textarea
              {...register("content")}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              rows={6}
              placeholder="输入提示词内容..."
              disabled={isPending}
            />
            {errors.content && (
              <p className="mt-1 text-xs text-destructive">{errors.content.message}</p>
            )}
          </div>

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