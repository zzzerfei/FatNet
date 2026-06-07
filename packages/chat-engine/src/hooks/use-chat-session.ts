import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ConversationItem } from '@fatnet/ui';
import { useConversations, useDeleteConversation } from '../chat-hooks';
import { togglePinConversation, renameConversation } from '../api/chat.api';

export interface UseChatSessionOptions {
  conversationId?: string;
  onConversationCreated?: (id: string) => void;
  onConversationDeleted?: (id: string) => void;
  /** 新建对话回调 — 不创建后端会话，仅重置 UI */
  onNewChat?: () => void;
  /** 删除确认回调 — 返回 true 表示确认删除，替代 window.confirm */
  confirmDelete?: (id: string) => Promise<boolean> | boolean;
}

export interface UseChatSessionReturn {
  conversations: ConversationItem[];
  isCreatingConversation: boolean;
  handleNewChat: () => void;
  handleDeleteChat: (id: string) => Promise<void>;
  handleTogglePin: (id: string) => Promise<void>;
  handleRename: (id: string, title: string) => Promise<void>;
}

export function useChatSession({
  conversationId,
  onConversationCreated,
  onConversationDeleted,
  onNewChat,
  confirmDelete,
}: UseChatSessionOptions): UseChatSessionReturn {
  const queryClient = useQueryClient();

  const { data: conversationsData } = useConversations(1, 50);
  const deleteConv = useDeleteConversation();

  const conversations: ConversationItem[] = (conversationsData?.items ?? []).map((c) => ({
    id: c.id,
    title: c.title,
    pinned: c.pinned,
  }));

  const handleNewChat = useCallback(() => {
    onNewChat?.();
  }, [onNewChat]);

  const handleDeleteChat = useCallback(
    async (id: string) => {
      const confirmed = confirmDelete ? await confirmDelete(id) : true;
      if (!confirmed) return;
      try {
        await deleteConv.mutateAsync(id);
        if (conversationId === id) onConversationDeleted?.(id);
      } catch {
        toast.error('删除失败，请重试');
      }
    },
    [deleteConv, conversationId, onConversationDeleted, confirmDelete],
  );

  const handleTogglePin = useCallback(
    async (id: string) => {
      try {
        await togglePinConversation(id);
        await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      } catch {
        toast.error('置顶操作失败');
      }
    },
    [queryClient],
  );

  const handleRename = useCallback(
    async (id: string, title: string) => {
      try {
        await renameConversation(id, title);
        await queryClient.invalidateQueries({ queryKey: ['conversations'] });
        toast.success('重命名成功');
      } catch {
        toast.error('重命名失败');
      }
    },
    [queryClient],
  );

  return {
    conversations,
    isCreatingConversation: false,
    handleNewChat,
    handleDeleteChat,
    handleTogglePin,
    handleRename,
  };
}
