import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { LoadingSkeleton, ErrorState, EmptyState } from '@fatnet/ui';
import { ArrowLeft } from 'lucide-react';
import {
  useAppList,
  useAppPrompts,
  useCreateAppPrompt,
  useUpdateAppPrompt,
  useDeleteAppPrompt,
} from '../features/apps/hooks/useApps';
import { AppPromptList } from '../features/apps/components/AppPromptList';
import type { AppPromptItem } from '../features/apps/api/appsApi';

const ROLE_TABS = [
  { key: 'admin', label: '管理员提示词', desc: '管理员角色使用的提示词' },
  { key: 'user', label: '用户提示词', desc: '普通用户角色使用的提示词' },
  { key: 'all', label: '通用提示词', desc: '所有角色共享的提示词' },
] as const;

interface PromptFormData {
  role: 'admin' | 'user' | 'all';
  name: string;
  content: string;
}

export function AppDetailPage() {
  const { id } = useParams<{ id: string }>();

  if (!id) {
    return <ErrorState title="参数错误" description="缺少应用 ID" />;
  }

  return <AppDetailContent appId={id} />;
}

function AppDetailContent({ appId }: { appId: string }) {
  const { data: appsData } = useAppList();
  const app = appsData?.items.find((a) => a.id === appId);

  const { data: prompts, isLoading, isError, error, refetch } = useAppPrompts(appId);
  const createPrompt = useCreateAppPrompt();
  const updatePrompt = useUpdateAppPrompt();
  const deletePrompt = useDeleteAppPrompt();

  const [showPromptForm, setShowPromptForm] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<AppPromptItem | null>(null);
  const [promptForm, setPromptForm] = useState<PromptFormData>({
    role: 'all',
    name: '',
    content: '',
  });
  const [activeRole, setActiveRole] = useState<(typeof ROLE_TABS)[number]['key']>('all');

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptForm.name.trim() || !promptForm.content.trim()) return;

    if (editingPrompt) {
      await updatePrompt.mutateAsync({
        appId,
        promptId: editingPrompt.id,
        ...promptForm,
      });
    } else {
      await createPrompt.mutateAsync({ appId, ...promptForm });
    }
    setShowPromptForm(false);
    setEditingPrompt(null);
    setPromptForm({ role: 'all', name: '', content: '' });
  };

  const handleEditPrompt = (prompt: AppPromptItem) => {
    setEditingPrompt(prompt);
    setPromptForm({
      role: prompt.role as PromptFormData['role'],
      name: prompt.name,
      content: prompt.content,
    });
    setShowPromptForm(true);
  };

  const handleDeletePrompt = async (promptId: string) => {
    if (!window.confirm('确定要删除此提示词吗？')) return;
    await deletePrompt.mutateAsync({ appId, promptId });
  };

  if (isLoading) {
    return (
      <div>
        <Link
          to="/apps"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4" /> 返回应用列表
        </Link>
        <LoadingSkeleton lines={6} />
      </div>
    );
  }

  if (isError) {
    return (
      <div>
        <Link
          to="/apps"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4" /> 返回应用列表
        </Link>
        <ErrorState
          title="加载失败"
          description={(error as Error)?.message ?? '加载应用详情失败'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!app) {
    return (
      <div>
        <Link
          to="/apps"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4" /> 返回应用列表
        </Link>
        <ErrorState title="应用不存在" description="该应用可能已被删除" />
      </div>
    );
  }

  const isPromptPending = createPrompt.isPending || updatePrompt.isPending;

  return (
    <>
      <Link
        to="/apps"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="h-4 w-4" /> 返回应用列表
      </Link>

      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground">{app.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          路由：/{app.route}
          {app.description && ` · ${app.description}`}
        </p>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <div className="flex gap-2 rounded-lg bg-accent/30 p-1">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveRole(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeRole === tab.key
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            setEditingPrompt(null);
            setPromptForm({ role: activeRole, name: '', content: '' });
            setShowPromptForm(true);
          }}
          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          + 新增提示词
        </button>
      </div>

      <p className="mb-4 text-xs text-muted-foreground">
        {ROLE_TABS.find((t) => t.key === activeRole)?.desc}
      </p>

      {prompts && (
        <AppPromptList
          prompts={prompts[activeRole]}
          onEdit={handleEditPrompt}
          onDelete={handleDeletePrompt}
          roleLabel={ROLE_TABS.find((t) => t.key === activeRole)?.label ?? ''}
          deletePending={deletePrompt.isPending ? deletePrompt.variables?.promptId : null}
        />
      )}

      {showPromptForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-border bg-background p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-foreground">
              {editingPrompt ? '编辑提示词' : '新增提示词'}
            </h3>

            <form onSubmit={handlePromptSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-1">角色</label>
                <select
                  value={promptForm.role}
                  onChange={(e) =>
                    setPromptForm((p) => ({ ...p, role: e.target.value as PromptFormData['role'] }))
                  }
                  className="w-full rounded-lg border border-border bg-accent/30 px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  {ROLE_TABS.map((tab) => (
                    <option key={tab.key} value={tab.key}>
                      {tab.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-muted-foreground mb-1">名称</label>
                <input
                  type="text"
                  value={promptForm.name}
                  onChange={(e) => setPromptForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="提示词名称"
                  required
                  className="w-full rounded-lg border border-border bg-accent/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm text-muted-foreground mb-1">内容</label>
                <textarea
                  value={promptForm.content}
                  onChange={(e) => setPromptForm((p) => ({ ...p, content: e.target.value }))}
                  placeholder="提示词内容..."
                  rows={6}
                  required
                  className="w-full rounded-lg border border-border bg-accent/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPromptForm(false);
                    setEditingPrompt(null);
                  }}
                  className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={isPromptPending}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {isPromptPending ? '保存中...' : editingPrompt ? '保存修改' : '创建提示词'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
