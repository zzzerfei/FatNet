import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { LoadingSkeleton, ErrorState, EmptyState } from '@fatnet/ui';
import { MessageSquare, Sparkles, Shield, FileText, Bot, Plus, Pencil, Trash2, X } from 'lucide-react';
import { useChatConfig, useUpdateChatConfig } from '../features/chat-config/hooks/useChatConfig';
import type { ChatConfig, UpdateChatConfigInput } from '../features/chat-config/api/types';
import {
  useChatRolesList,
  useCreateChatRole,
  useUpdateChatRole,
  useDeleteChatRole,
} from '../features/chat-roles/hooks/useChatRoles';
import type { ChatRoleItem, CreateChatRoleInput, UpdateChatRoleInput } from '../features/chat-roles/api/types';

// ── 功能配置项组件 ──
interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled: boolean;
  promptKey: string;
  showToggle?: boolean;
  onToggle?: (enabled: boolean) => void;
  onPromptKeyChange: (key: string) => void;
}

function FeatureCard({
  icon,
  title,
  description,
  enabled,
  promptKey,
  showToggle = true,
  onToggle,
  onPromptKeyChange,
}: FeatureCardProps) {
  return (
    <div className="flex items-start gap-4 rounded-lg border bg-card p-4">
      <div className="mt-0.5 shrink-0 text-muted-foreground">{icon}</div>
      <div className="flex-1 min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-medium text-foreground">{title}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          </div>
          {showToggle && (
            <label className="relative inline-flex shrink-0 items-center cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => onToggle?.(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-muted rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
            </label>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={promptKey}
            onChange={(e) => onPromptKeyChange(e.target.value)}
            placeholder="输入提示词 Key"
            className="flex-1 h-8 rounded-md border bg-transparent px-2.5 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <span className="text-[10px] text-muted-foreground whitespace-nowrap">绑定提示词 Key</span>
        </div>
      </div>
    </div>
  );
}

// ── 角色编辑弹窗 ──
interface RoleModalProps {
  mode: 'create' | 'edit';
  role?: ChatRoleItem;
  onClose: () => void;
  onSubmit: (data: CreateChatRoleInput | UpdateChatRoleInput) => void;
  isSubmitting: boolean;
}

function RoleModal({ mode, role, onClose, onSubmit, isSubmitting }: RoleModalProps) {
  const [name, setName] = useState(role?.name ?? '');
  const [promptKey, setPromptKey] = useState(role?.promptKey ?? '');

  const handleSubmit = () => {
    if (!name.trim()) {
      toast.error('请输入角色名称');
      return;
    }
    if (!promptKey.trim()) {
      toast.error('请输入或选择提示词 Key');
      return;
    }
    onSubmit({ name: name.trim(), promptKey: promptKey.trim() });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card border rounded-2xl shadow-xl max-w-md w-full mx-4 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">
            {mode === 'create' ? '新建角色' : '编辑角色'}
          </h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">角色名称</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="如：代码助手"
              className="w-full h-9 rounded-lg border bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">绑定提示词 Key</label>
            <input
              type="text"
              value={promptKey}
              onChange={(e) => setPromptKey(e.target.value)}
              placeholder="如：role.code-assistant"
              className="w-full h-9 rounded-lg border bg-transparent px-3 text-sm font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              输入 PromptRegistry 中已存在的提示词 Key
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-xl border text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isSubmitting ? '保存中...' : mode === 'create' ? '创建' : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── 删除确认弹窗 ──
function DeleteRoleModal({
  role,
  onClose,
  onConfirm,
  isSubmitting,
}: {
  role: ChatRoleItem;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card border rounded-2xl shadow-xl max-w-sm w-full mx-4 p-6 space-y-4">
        <h3 className="text-base font-semibold text-foreground">删除角色</h3>
        <p className="text-sm text-muted-foreground">
          确定要删除角色 <span className="text-foreground font-medium">{role.name}</span> 吗？删除后不可恢复。
        </p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-xl border text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm rounded-xl bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isSubmitting ? '删除中...' : '确认删除'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── 主页面 ──
export function ChatManagementPage() {
  const { data: config, isLoading, error, refetch } = useChatConfig();
  const { data: roleList, isLoading: rolesLoading } = useChatRolesList();
  const updateMutation = useUpdateChatConfig();
  const createRoleMutation = useCreateChatRole();
  const updateRoleMutation = useUpdateChatRole();
  const deleteRoleMutation = useDeleteChatRole();

  const [localConfig, setLocalConfig] = useState<ChatConfig | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingRole, setEditingRole] = useState<ChatRoleItem | undefined>();
  const [deletingRole, setDeletingRole] = useState<ChatRoleItem | undefined>();

  const effectiveConfig = localConfig ?? config;

  const handleFieldChange = useCallback(
    <K extends keyof ChatConfig>(field: K, partial: Partial<ChatConfig[K]>) => {
      if (!effectiveConfig) return;
      setLocalConfig({
        ...effectiveConfig,
        [field]: { ...effectiveConfig[field], ...partial },
      });
    },
    [effectiveConfig],
  );

  const handleSave = useCallback(() => {
    if (!effectiveConfig) return;
    updateMutation.mutate(effectiveConfig as UpdateChatConfigInput);
  }, [effectiveConfig, updateMutation]);

  const handleCreateRole = useCallback((data: CreateChatRoleInput | UpdateChatRoleInput) => {
    createRoleMutation.mutate(data as CreateChatRoleInput, {
      onSuccess: () => setModalMode(null),
    });
  }, [createRoleMutation]);

  const handleUpdateRole = useCallback((data: CreateChatRoleInput | UpdateChatRoleInput) => {
    if (!editingRole) return;
    updateRoleMutation.mutate(
      { id: editingRole.id, ...(data as UpdateChatRoleInput) },
      { onSuccess: () => { setModalMode(null); setEditingRole(undefined); } },
    );
  }, [editingRole, updateRoleMutation]);

  const handleToggleRole = useCallback((role: ChatRoleItem) => {
    updateRoleMutation.mutate({ id: role.id, isActive: !role.isActive });
  }, [updateRoleMutation]);

  const handleDeleteRole = useCallback(() => {
    if (!deletingRole) return;
    deleteRoleMutation.mutate(deletingRole.id, {
      onSuccess: () => setDeletingRole(undefined),
    });
  }, [deletingRole, deleteRoleMutation]);

  if (isLoading) return <LoadingSkeleton />;
  if (error) return <ErrorState title="加载失败" description={error.message} onRetry={() => refetch()} />;

  const roles = roleList ?? [];
  const saveDisabled = !effectiveConfig || updateMutation.isPending;

  return (
    <>
      {/* modals */}
      {modalMode && (
        <RoleModal
          mode={modalMode}
          role={editingRole}
          onClose={() => { setModalMode(null); setEditingRole(undefined); }}
          onSubmit={modalMode === 'create' ? handleCreateRole : handleUpdateRole}
          isSubmitting={createRoleMutation.isPending || updateRoleMutation.isPending}
        />
      )}
      {deletingRole && (
        <DeleteRoleModal
          role={deletingRole}
          onClose={() => setDeletingRole(undefined)}
          onConfirm={handleDeleteRole}
          isSubmitting={deleteRoleMutation.isPending}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">聊天管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">管理聊天功能开关和提示词绑定</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saveDisabled}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {updateMutation.isPending ? '保存中...' : '保存配置'}
        </button>
      </div>

      <div className="mt-6 space-y-4">
        <h2 className="text-sm font-medium text-muted-foreground">功能配置</h2>

        <FeatureCard
          icon={<Sparkles className="h-5 w-5" />}
          title="提示词美化"
          description="用户在输入框点击美化按钮时，用 AI 优化输入文本"
          enabled={effectiveConfig?.beautifier.enabled ?? false}
          promptKey={effectiveConfig?.beautifier.promptKey ?? ''}
          onToggle={(v) => handleFieldChange('beautifier', { enabled: v })}
          onPromptKeyChange={(v) => handleFieldChange('beautifier', { promptKey: v })}
        />

        <FeatureCard
          icon={<FileText className="h-5 w-5" />}
          title="标题生成"
          description="会话首次回复后自动生成标题"
          enabled={effectiveConfig?.titleGenerator.enabled ?? false}
          promptKey={effectiveConfig?.titleGenerator.promptKey ?? ''}
          onToggle={(v) => handleFieldChange('titleGenerator', { enabled: v })}
          onPromptKeyChange={(v) => handleFieldChange('titleGenerator', { promptKey: v })}
        />

        <FeatureCard
          icon={<Shield className="h-5 w-5" />}
          title="内容过滤"
          description="对用户输入进行安全过滤"
          enabled={effectiveConfig?.contentFilter.enabled ?? false}
          promptKey={effectiveConfig?.contentFilter.promptKey ?? ''}
          onToggle={(v) => handleFieldChange('contentFilter', { enabled: v })}
          onPromptKeyChange={(v) => handleFieldChange('contentFilter', { promptKey: v })}
        />

        <FeatureCard
          icon={<Bot className="h-5 w-5" />}
          title="默认系统提示词"
          description="新对话默认使用的系统提示词"
          enabled={true}
          showToggle={false}
          promptKey={effectiveConfig?.systemDefault.promptKey ?? ''}
          onPromptKeyChange={(v) => handleFieldChange('systemDefault', { promptKey: v })}
        />

        {/* ── 角色管理 ── */}
        <div className="flex items-center justify-between pt-4">
          <h2 className="text-sm font-medium text-muted-foreground">系统角色</h2>
          <button
            onClick={() => setModalMode('create')}
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            新建角色
          </button>
        </div>

        {rolesLoading ? (
          <LoadingSkeleton />
        ) : roles.length === 0 ? (
          <EmptyState
            title="暂无角色"
            description="点击「新建角色」创建第一个聊天角色"
          />
        ) : (
          <div className="rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">排序</th>
                  <th className="px-4 py-2.5 font-medium">名称</th>
                  <th className="px-4 py-2.5 font-medium">Prompt Key</th>
                  <th className="px-4 py-2.5 font-medium">状态</th>
                  <th className="px-4 py-2.5 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr
                    key={role.id}
                    className="border-b last:border-0 hover:bg-muted/20 transition-colors"
                  >
                    <td className="px-4 py-2.5 text-muted-foreground text-xs">{role.sortOrder}</td>
                    <td className="px-4 py-2.5 text-foreground">{role.name}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {role.promptKey}
                    </td>
                    <td className="px-4 py-2.5">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={role.isActive}
                          onChange={() => handleToggleRole(role)}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4.5 bg-muted rounded-full peer peer-checked:bg-emerald-500 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all" />
                      </label>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => { setEditingRole(role); setModalMode('edit'); }}
                          className="inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Pencil className="h-3 w-3" />
                          编辑
                        </button>
                        <button
                          onClick={() => setDeletingRole(role)}
                          className="inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-destructive transition-colors ml-2"
                        >
                          <Trash2 className="h-3 w-3" />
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
    </>
  );
}
