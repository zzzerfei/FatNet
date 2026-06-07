import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { editMessage, deleteMessage, searchMessages as searchMessagesApi } from '../api/chat.api';
import type { SearchResultItem } from '../api/chat.api';

export interface UseChatActionsOptions {
  conversationId?: string;
  setMessages: (messages: unknown[] | ((prev: unknown[]) => unknown[])) => void;
  sendMessage: (message: { text: string }, options?: { body?: Record<string, unknown> }) => void;
  selectedPromptKey?: string;
  /** 当前选中的模型配置 ID */
  selectedModelId?: string | null;
}

export interface UseChatActionsReturn {
  handleCopy: (content: string, _messageId: string) => Promise<void>;
  handleEditSubmit: (messageId: string, content: string) => Promise<void>;
  handleDeleteMessage: (messageId: string) => Promise<void>;
  handleSearchMessages: (query: string) => Promise<{ items: SearchResultItem[]; total: number }>;
}

export function useChatActions({
  conversationId,
  setMessages,
  sendMessage,
  selectedPromptKey,
  selectedModelId,
}: UseChatActionsOptions) {
  const queryClient = useQueryClient();

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- callback signature must match UI prop type
  const handleCopy = useCallback(async (content: string, _messageId: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success('已复制到剪贴板');
    } catch {
      toast.error('复制失败');
    }
  }, []);

  const handleEditSubmit = useCallback(
    async (messageId: string, content: string) => {
      if (!content.trim() || !conversationId) return;
      try {
        // 1. 更新 DB（删除该消息之后的消息）
        await editMessage(messageId, { content: content.trim(), conversationId });
        // 2. 截断 useChat 消息列表到编辑的消息（含编辑后的内容）
        setMessages((prev: unknown[]) => {
          const prevArr = prev as { id: string; parts?: { type: string; text: string }[] }[];
          const idx = prevArr.findIndex((m) => m.id === messageId);
          if (idx === -1) return prev;
          const edited = prevArr[idx];
          return [
            ...prevArr.slice(0, idx),
            { ...edited, parts: [{ type: 'text' as const, text: content.trim() }] },
          ];
        });
        // 3. 用编辑后的内容重新发送
        sendMessage(
          { text: content.trim() },
          {
            body: {
              promptKey: selectedPromptKey ?? undefined,
              modelConfigId: selectedModelId ?? undefined,
            },
          },
        );
        // 4. 使历史缓存失效
        queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      } catch (err) {
        console.error('Edit message failed:', err);
        toast.error('编辑失败，请重试');
      }
    },
    [conversationId, queryClient, setMessages, sendMessage, selectedPromptKey, selectedModelId],
  );

  const handleDeleteMessage = useCallback(
    async (messageId: string) => {
      try {
        await deleteMessage(messageId);
        queryClient.invalidateQueries({ queryKey: ['messages'] });
      } catch {
        toast.error('删除消息失败');
      }
    },
    [queryClient],
  );

  const handleSearchMessages = useCallback(async (query: string) => {
    const result = await searchMessagesApi(query);
    return { items: result.items, total: result.total };
  }, []);

  return {
    handleCopy,
    handleEditSubmit,
    handleDeleteMessage,
    handleSearchMessages,
  };
}
