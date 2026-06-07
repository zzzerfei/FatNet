import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { UIMessage } from '@ai-sdk/react';
import type { AvailableModels, ModelItem, Message } from '@fatnet/shared-schemas';
import { useChat, extractMessageText } from '../use-chat';
import { useMessagesFlat, useAvailableModels } from '../chat-hooks';

/** 将后端 Message[] 转换为 AI SDK UIMessage[]（仅用于 initialMessages） */
export function toUIMessages(messages: Message[]): UIMessage[] {
  return messages.map((m) => {
    const msgAny = m as Record<string, unknown>;
    const parts: UIMessage['parts'] = [{ type: 'text' as const, text: m.content }];

    if (msgAny.reasoningContent) {
      parts.unshift({ type: 'reasoning' as const, text: msgAny.reasoningContent as string });
    }

    return {
      id: m.id,
      role: m.role as 'user' | 'assistant',
      parts,
      ...(m.attachments ? { attachments: m.attachments } : {}),
      ...(m.createdAt ? { createdAt: m.createdAt } : {}),
      ...(msgAny.modelName ? { metadata: { modelName: msgAny.modelName } } : {}),
    } as UIMessage;
  });
}

export interface UseChatStreamOptions {
  conversationId?: string;
  modelConfigId?: string | null;
  promptKey?: string;
}

export interface UseChatStreamReturn {
  messages: ReturnType<typeof useChat>['messages'];
  setMessages: ReturnType<typeof useChat>['setMessages'];
  sendMessage: ReturnType<typeof useChat>['sendMessage'];
  stop: ReturnType<typeof useChat>['stop'];
  regenerate: ReturnType<typeof useChat>['regenerate'];
  resumeStream: ReturnType<typeof useChat>['resumeStream'];
  status: ReturnType<typeof useChat>['status'];
  error: ReturnType<typeof useChat>['error'];
  isStreaming: boolean;
  streamTimeout: boolean;
  historyMessages: Message[] | undefined;
  fetchNextPage: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  modelsData: AvailableModels | undefined;
  systemModels: ModelItem[];
  personalModels: ModelItem[];
}

export function useChatStream(options: UseChatStreamOptions): UseChatStreamReturn {
  const { conversationId, modelConfigId } = options;
  const queryClient = useQueryClient();

  // ── 历史消息（仅用于 initialMessages 注入，不再持续同步） ──
  const {
    data: historyMessages,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMessagesFlat(conversationId);

  // ── 将历史消息转为 UIMessage[] ──
  // 注入完成后不再重新计算，避免 invalidateQueries 导致不必要的更新
  const injectedConvIdRef = useRef<string | undefined>(undefined);
  const initialMessages = useMemo(() => {
    // 已经注入过的会话不再重新计算 initialMessages
    if (conversationId === injectedConvIdRef.current) return undefined;
    return historyMessages && historyMessages.length > 0
      ? toUIMessages(historyMessages)
      : undefined;
  }, [conversationId, historyMessages]);

  const {
    messages,
    setMessages,
    sendMessage,
    stop,
    regenerate,
    resumeStream,
    status,
    error: chatError,
  } = useChat({ conversationId, modelConfigId, initialMessages });

  // ── conversationId 变化时清空旧消息并重置注入标记 ──
  // 注意：从 undefined → 有值（新会话创建）时不清空，因为当前消息就是新会话的消息
  const injectedRef = useRef(false);
  const prevConvIdRef = useRef(conversationId);
  useEffect(() => {
    if (prevConvIdRef.current !== conversationId) {
      // 仅在切换会话时清空（从有值 → 另一个有值），新会话创建（undefined → 有值）不清空
      if (prevConvIdRef.current !== undefined) {
        setMessages([]);
        injectedRef.current = false;
        injectedConvIdRef.current = undefined;
      }
      prevConvIdRef.current = conversationId;
    }
  }, [conversationId, setMessages]);

  // ── 当 initialMessages 延迟到达时，手动注入到 useChat ──
  // useChat 的 messages prop 只在首次渲染时使用，后续变化不会反映
  useEffect(() => {
    if (
      initialMessages &&
      initialMessages.length > 0 &&
      messages.length === 0 &&
      !injectedRef.current
    ) {
      setMessages(initialMessages);
      injectedRef.current = true;
      injectedConvIdRef.current = conversationId;
    }
  }, [initialMessages, messages.length, setMessages, conversationId]);

  const isStreaming = status === 'streaming' || status === 'submitted';

  // ── 流式超时检测：streaming 超过 60 秒无内容则自动中止 ──
  const [streamTimeout, setStreamTimeout] = useState(false);
  const streamStartRef = useRef<number | null>(null);
  const lastContentLenRef = useRef(0);
  const timeoutTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isStreaming) {
      if (!streamStartRef.current) {
        streamStartRef.current = Date.now();
        lastContentLenRef.current = messages.reduce(
          (sum, m) => sum + extractMessageText(m).length,
          0,
        );
      }
      // 每 5 秒检查一次是否有新内容
      if (!timeoutTimerRef.current) {
        timeoutTimerRef.current = setInterval(() => {
          const currentLen = messages.reduce((sum, m) => sum + extractMessageText(m).length, 0);
          if (currentLen > lastContentLenRef.current) {
            // 有新内容，重置计时
            lastContentLenRef.current = currentLen;
            streamStartRef.current = Date.now();
          } else if (streamStartRef.current && Date.now() - streamStartRef.current > 60_000) {
            // 60 秒无新内容，触发超时
            setStreamTimeout(true);
            stop();
          }
        }, 5_000);
      }
    } else {
      // 非流式状态，清理计时器
      if (timeoutTimerRef.current) {
        clearInterval(timeoutTimerRef.current);
        timeoutTimerRef.current = null;
      }
      streamStartRef.current = null;
      if (streamTimeout) {
        // 超时后状态恢复时，保持 streamTimeout 让 UI 展示
        // 下次发送时清除
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming, messages, stop]);

  // 发送新消息时清除超时状态
  const originalSendMessage = sendMessage;
  const wrappedSendMessage = (...args: Parameters<typeof originalSendMessage>) => {
    setStreamTimeout(false);
    return originalSendMessage(...args);
  };

  // ── 可用模型 ──
  const { data: modelsData } = useAvailableModels(true);
  const systemModels = modelsData?.system ?? [];
  const personalModels = modelsData?.personal ?? [];

  // ── 流式完成后 invalidate 历史缓存，确保最终一致性 ──
  // 仅在正常完成（有 assistant 内容）时触发，取消/错误时不触发
  const prevStatusRef = useRef(status);
  useEffect(() => {
    if (prevStatusRef.current === 'streaming' && status === 'ready' && conversationId) {
      // 检查最后一条 assistant 消息是否有内容（区分正常完成 vs 中止）
      const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
      const hasContent = lastAssistant && extractMessageText(lastAssistant).trim().length > 0;
      if (hasContent) {
        queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      }
    }
    prevStatusRef.current = status;
  }, [status, conversationId, queryClient, messages]);

  return {
    messages,
    setMessages,
    sendMessage: wrappedSendMessage,
    stop,
    regenerate,
    resumeStream,
    status,
    error: chatError,
    isStreaming,
    streamTimeout,
    historyMessages,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    modelsData,
    systemModels,
    personalModels,
  };
}
