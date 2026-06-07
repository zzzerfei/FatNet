import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AppItem } from '../api/appsApi';
import { appFormSchema } from '../api/schemas';
import type { AppFormInput } from '../api/types';

interface AppFormProps {
  editingApp: AppItem | null;
  isPending: boolean;
  onSubmit: (data: { name: string; route: string; description: string }) => void;
  onCancel: () => void;
}

export function AppForm({ editingApp, isPending, onSubmit, onCancel }: AppFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<AppFormInput>({
    resolver: zodResolver(appFormSchema),
    defaultValues: {
      name: '',
      route: '',
      description: '',
    },
  });

  const routeValue = watch('route');

  useEffect(() => {
    if (editingApp) {
      reset({
        name: editingApp.name,
        route: editingApp.route,
        description: editingApp.description ?? '',
      });
    } else {
      reset({ name: '', route: '', description: '' });
    }
  }, [editingApp, reset]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-2xl">
        <h3 className="text-lg font-semibold text-foreground">
          {editingApp ? '编辑应用' : '新建应用'}
        </h3>

        <form onSubmit={handleSubmit((data) => onSubmit(data))} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm text-muted-foreground mb-1">应用名称</label>
            <input
              type="text"
              {...register('name')}
              placeholder="例如：AI Chat"
              className="w-full rounded-lg border border-border bg-accent/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm text-muted-foreground mb-1">路由标识</label>
            <input
              type="text"
              {...register('route')}
              placeholder="例如：chat"
              className="w-full rounded-lg border border-border bg-accent/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            {errors.route ? (
              <p className="mt-1 text-xs text-destructive">{errors.route.message}</p>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">仅支持小写字母、数字和连字符</p>
            )}
          </div>

          {!editingApp && (
            <div>
              <label className="block text-sm text-muted-foreground mb-1">前端路由</label>
              <input
                type="text"
                value={`/${routeValue || 'xxx'}`}
                disabled
                className="w-full rounded-lg border border-border bg-accent/10 px-3 py-2 text-sm text-muted-foreground"
              />
            </div>
          )}

          <div>
            <label className="block text-sm text-muted-foreground mb-1">描述（可选）</label>
            <textarea
              {...register('description')}
              placeholder="简要描述应用功能..."
              rows={3}
              className="w-full rounded-lg border border-border bg-accent/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none resize-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {isPending ? '保存中...' : editingApp ? '保存修改' : '创建应用'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
