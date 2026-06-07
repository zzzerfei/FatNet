import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { LoadingSkeleton, ErrorState, EmptyState } from '@fatnet/ui';
import { PROMPT_KEYS } from '@fatnet/shared-schemas';
import {
  usePromptRegistryList,
  usePromptRegistryVersions,
  useCreatePromptRegistry,
  useUpdatePromptRegistry,
  useDeletePromptRegistry,
  useRollbackPromptRegistry,
} from '../features/prompt-registry/hooks/usePromptRegistry';
import type { PromptRegistryItem } from '../features/prompt-registry/api/types';
import type {
  CreatePromptRegistryInput,
  UpdatePromptRegistryInput,
} from '@fatnet/shared-schemas';

// ── 类型标签映射 ──
const TYPE_TABS = [
  { key: '', label: '全部' },
  { key: 'SYSTEM', label: '系统提示' },
  { key: 'ROLE', label: '角色管理' },
  { key: 'BEAUTIFIER', label: '美化配置' },
  { key: 'CONTENT_FILTER', label: '安全过滤' },
  { key: 'TITLE_GENERATOR', label: '标题生成' },
  { key: 'CUSTOM', label: '自定义' },
] as const;

const TYPE_LABELS: Record<string, string> = {
  SYSTEM: '系统',
  ROLE: '角色',
  BEAUTIFIER: '美化',
  TITLE_GENERATOR: '标题',
  CONTENT_FILTER: '安全',
  CUSTOM: '自定义',
};

const VISIBILITY_LABELS: Record<string, string> = {
  ADMIN: '管理员',
  USER: '用户',
  ALL: '所有人',
};

const SCOPE_LABELS: Record<string, string> = {
  GLOBAL: '全局',
  APP: '应用专属',
};

export function PromptRegistryPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PromptRegistryItem | null>(null);
  const [showVersions, setShowVersions] = useState<string | null>(null);
  const [formKey, setFormKey] = useState('');
  const [formType, setFormType] = useState('CUSTOM');
  const [formName, setFormName] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formVisibility, setFormVisibility] = useState('ADMIN');
  const [formDescription, setFormDescription] = useState('');
  const [formSortOrder, setFormSortOrder] = useState(0);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = usePromptRegistryList({
    page,
    pageSize: 20,
    type: typeFilter || undefined,
    search: search || undefined,
  });

  const { data: versionData } = usePromptRegistryVersions(showVersions);

  const createMut = useCreatePromptRegistry();
  const updateMut = useUpdatePromptRegistry();
  const deleteMut = useDeletePromptRegistry();
  const rollbackMut = useRollbackPromptRegistry();

  const items = data?.items ?? [];

  // ── Form handlers ──
  const openCreate = () => {
    setEditingItem(null);
    setFormKey('');
    setFormType('CUSTOM');
    setFormName('');
    setFormContent('');
    setFormVisibility('ADMIN');
    setFormDescription('');
    setFormSortOrder(0);
    setMutationError(null);
    setShowForm(true);
  };

  const openEdit = (item: PromptRegistryItem) => {
    setEditingItem(item);
    setFormKey(item.key);
    setFormType(item.type);
    setFormName(item.name);
    setFormContent(item.content);
    setFormVisibility(item.visibility);
    setFormDescription(item.description ?? '');
    setFormSortOrder(item.sortOrder);
    setMutationError(null);
    setShowForm(true);
  };

  const handleSubmit = async () => {
    setMutationError(null);
    try {
      if (editingItem) {
        const input: UpdatePromptRegistryInput = {
          name: formName,
          content: formContent,
          visibility: formVisibility,
          description: formDescription || undefined,
          sortOrder: formSortOrder,
        };
        await updateMut.mutateAsync({ id: editingItem.id, input });
        toast.success('提示词已更新');
      } else {
        const input: CreatePromptRegistryInput = {
          key: formKey,
          type: formType,
          name: formName,
          content: formContent,
          visibility: formVisibility,
          description: formDescription || undefined,
          sortOrder: formSortOrder,
        };
        await createMut.mutateAsync(input);
        toast.success('提示词已创建');
      }
      setShowForm(false);
    } catch (err) {
      setMutationError(err instanceof Error ? err.message : '操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('确定删除该提示词？版本历史也会一并删除。')) return;
    try {
      await deleteMut.mutateAsync(id);
      toast.success('已删除');
    } catch (err) {
      toast.error('删除失败');
    }
  };

  const handleToggleActive = async (item: PromptRegistryItem) => {
    try {
      await updateMut.mutateAsync({
        id: item.id,
        input: { isActive: !item.isActive },
      });
      toast.success(item.isActive ? '已禁用' : '已启用');
    } catch {
      toast.error('操作失败');
    }
  };

  const handleRollback = async (versionId: string) => {
    if (!showVersions) return;
    if (!window.confirm('确定回滚到该版本？当前内容将保存为新版本。')) return;
    try {
      await rollbackMut.mutateAsync({ id: showVersions, versionId });
      toast.success('已回滚');
      setShowVersions(null);
    } catch {
      toast.error('回滚失败');
    }
  };

  const handleSearch = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setPage(1);
    }
  }, []);

  if (isError) {
    return (
      <ErrorState
        title="加载失败"
        description={(error as Error)?.message ?? '请刷新重试'}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground font-heading">提示词管理</h1>
        <p className="text-sm text-muted-foreground mt-1">
          统一管理所有 AI 提示词，通过语义化 Key 引用
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl bg-accent/20 border border-border p-0.5 gap-0.5 flex-wrap">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => { setTypeFilter(tab.key); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                typeFilter === tab.key
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        <input
          type="text"
          placeholder="搜索 Key 或名称..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleSearch}
          className="w-48 h-9 px-3 rounded-xl bg-background border border-border text-sm
                     placeholder:text-muted-foreground outline-none
                     focus:border-primary/30 focus:ring-1 focus:ring-primary/20"
        />

        <button
          onClick={openCreate}
          className="h-9 px-4 rounded-xl text-sm font-medium
                     bg-primary text-primary-foreground shadow-sm
                     hover:opacity-90 transition-opacity"
        >
          + 新增提示词
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <LoadingSkeleton />
      ) : items.length === 0 ? (
        <EmptyState title="暂无提示词" description={typeFilter ? '该类型下暂无数据' : '点击"新增提示词"创建'} />
      ) : (
        <div className="rounded-xl border border-border bg-accent/20 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="text-left px-4 py-3 font-medium">Key</th>
                <th className="text-left px-4 py-3 font-medium">名称</th>
                <th className="text-left px-4 py-3 font-medium">类型</th>
                <th className="text-left px-4 py-3 font-medium">作用域</th>
                <th className="text-left px-4 py-3 font-medium">可见</th>
                <th className="text-center px-4 py-3 font-medium">版本</th>
                <th className="text-center px-4 py-3 font-medium">状态</th>
                <th className="text-right px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-border last:border-0 hover:bg-accent">
                  <td className="px-4 py-3">
                    <code className="text-xs bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                      {item.key}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-foreground font-medium">{item.name}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      {TYPE_LABELS[item.type] ?? item.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {SCOPE_LABELS[item.scope] ?? item.scope}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {VISIBILITY_LABELS[item.visibility] ?? item.visibility}
                  </td>
                  <td className="px-4 py-3 text-center text-muted-foreground text-xs">
                    v{item.version}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleToggleActive(item)}
                      className={`text-xs px-2 py-0.5 rounded-full transition-colors ${
                        item.isActive
                          ? 'bg-green-500/10 text-green-500'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {item.isActive ? '启用' : '禁用'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(item)}
                        className="h-7 px-2.5 rounded-lg text-xs text-muted-foreground
                                   hover:text-foreground hover:bg-accent/50 transition-colors"
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => setShowVersions(item.id)}
                        className="h-7 px-2.5 rounded-lg text-xs text-muted-foreground
                                   hover:text-foreground hover:bg-accent/50 transition-colors"
                      >
                        版本
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="h-7 px-2.5 rounded-lg text-xs text-red-400
                                   hover:text-red-300 hover:bg-red-500/10 transition-colors"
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

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="h-8 px-3 rounded-lg text-xs border border-border disabled:opacity-30
                       hover:bg-accent/30 transition-colors"
          >
            上一页
          </button>
          <span className="text-xs text-muted-foreground">
            {page} / {data.totalPages}
          </span>
          <button
            disabled={page >= data.totalPages}
            onClick={() => setPage(page + 1)}
            className="h-8 px-3 rounded-lg text-xs border border-border disabled:opacity-30
                       hover:bg-accent/30 transition-colors"
          >
            下一页
          </button>
        </div>
      )}

      {/* ── Form Dialog ── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowForm(false)}>
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card border border-border shadow-2xl mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 space-y-4">
              <h2 className="text-lg font-bold font-heading">
                {editingItem ? `编辑提示词: ${editingItem.key}` : '新增提示词'}
              </h2>

              {/* Key */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Key</label>
                <input
                  value={formKey}
                  onChange={(e) => setFormKey(e.target.value)}
                  placeholder="chat.beautifier"
                  disabled={!!editingItem}
                  className="w-full h-9 px-3 rounded-xl bg-background border border-border text-sm
                             disabled:opacity-50 outline-none focus:border-primary/30"
                />
              </div>

              {/* Type */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">类型</label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value)}
                  disabled={!!editingItem}
                  className="w-full h-9 px-3 rounded-xl bg-background border border-border text-sm
                             disabled:opacity-50 outline-none"
                >
                  {TYPE_TABS.filter((t) => t.key).map((t) => (
                    <option key={t.key} value={t.key}>{t.label}</option>
                  ))}
                </select>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">名称</label>
                <input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="聊天美化"
                  className="w-full h-9 px-3 rounded-xl bg-background border border-border text-sm
                             outline-none focus:border-primary/30"
                />
              </div>

              {/* Content */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">提示词内容</label>
                <textarea
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  rows={8}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm
                             outline-none focus:border-primary/30 resize-y font-mono text-xs"
                />
              </div>

              {/* Visibility + Description */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">可见性</label>
                  <select
                    value={formVisibility}
                    onChange={(e) => setFormVisibility(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-background border border-border text-sm outline-none"
                  >
                    <option value="ADMIN">管理员</option>
                    <option value="USER">登录用户</option>
                    <option value="ALL">所有人</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">排序</label>
                  <input
                    type="number"
                    value={formSortOrder}
                    onChange={(e) => setFormSortOrder(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-xl bg-background border border-border text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">描述</label>
                <input
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="简要描述用途"
                  className="w-full h-9 px-3 rounded-xl bg-background border border-border text-sm
                             outline-none focus:border-primary/30"
                />
              </div>

              {mutationError && (
                <div className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{mutationError}</div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowForm(false)}
                  className="h-9 px-4 rounded-xl text-sm border border-border hover:bg-accent/20 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!formKey || !formName || !formContent || createMut.isPending || updateMut.isPending}
                  className="h-9 px-4 rounded-xl text-sm bg-primary text-primary-foreground
                             disabled:opacity-40 hover:opacity-90 transition-opacity"
                >
                  {editingItem ? '保存' : '创建'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Version History Dialog ── */}
      {showVersions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowVersions(null)}>
          <div
            className="w-full max-w-md rounded-2xl bg-card border border-border shadow-2xl mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 space-y-4">
              <h2 className="text-lg font-bold font-heading">版本历史</h2>

              {!versionData || versionData.length === 0 ? (
                <p className="text-sm text-muted-foreground">暂无版本记录</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {versionData.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg border border-border"
                    >
                      <div>
                        <span className="text-sm font-medium">v{v.version}</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {new Date(v.createdAt).toLocaleString()}
                        </span>
                        {v.changeNote && (
                          <p className="text-xs text-muted-foreground mt-0.5">{v.changeNote}</p>
                        )}
                      </div>
                      <button
                        onClick={() => handleRollback(v.id)}
                        className="h-7 px-2.5 rounded-lg text-xs text-primary hover:bg-primary/10 transition-colors"
                      >
                        恢复
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={() => setShowVersions(null)}
                  className="h-9 px-4 rounded-xl text-sm border border-border hover:bg-accent/20 transition-colors"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
