import { useMemo, useRef, useState, useCallback } from 'react';
import { useChat as useAISDKChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import type { UIMessage } from '@ai-sdk/react';

/** 从 UIMessage 中提取文本内容 */
export function extractMessageText(msg: {
  content?: string;
  parts?: { type: string; text?: string }[];
}): string {
  if (msg.content) return msg.content;
  return (
    msg.parts
      ?.filter((p) => p.type === 'text')
      .map((p) => p.text)
      .join('') ?? ''
  );
}

export interface UseChatOptions {
  /** 会话 ID */
  conversationId?: string;
  /** 模型配置 ID（用于 regenerate 等不经过 sendMessage 的场景） */
  modelConfigId?: string | null;
  /** 提示词 Key（角色等） */
  promptKey?: string;
  /** 初始消息（仅在挂载时注入，之后 useChat 为唯一消息源） */
  initialMessages?: UIMessage[];
}

/**
 * 创建带 lastEventId 跟踪的自定义 fetch
 * 拦截 SSE 响应，解析每个事件的 id 字段并记录
 */
function createTrackingFetch() {
  let lastEventId: string | null = null;

  const trackingFetch: typeof globalThis.fetch = async (input, init) => {
    const response = await globalThis.fetch(input, init);

    if (!response.ok || !response.body) return response;

    // 拦截 SSE 响应流，跟踪 event id
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const stream = new ReadableStream({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            controller.close();
            return;
          }
          const text = decoder.decode(value, { stream: true });
          // 解析 SSE id: 行
          for (const line of text.split('\n')) {
            if (line.startsWith('id:')) {
              lastEventId = line.slice(3).trim();
            }
          }
          controller.enqueue(value);
        } catch (err) {
          controller.error(err);
        }
      },
      cancel() {
        reader.cancel();
      },
    });

    return new Response(stream, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  };

  return {
    fetch: trackingFetch,
    getLastEventId: () => lastEventId,
    resetLastEventId: () => { lastEventId = null; },
  };
}

/**
 * 聊天 hook（基于 Vercel AI SDK v6）
 *
 * transport 用 useMemo 稳定，避免每次 render 重建导致连接重置。
 * modelConfigId 同时通过 transport body 和 sendMessage body 传递：
 * - transport body：用于 regenerate 等不经过 sendMessage 的场景
 * - sendMessage body：确保每次发送使用最新选择的模型
 *
 * transport 的 body 使用 ref 跟踪最新 modelConfigId，
 * 避免 modelConfigId 变化时重建 transport 导致 useChat 重新初始化。
 */
export function useChat(options: UseChatOptions = {}) {
  // 用 ref 跟踪最新的 modelConfigId，避免 transport 重建
  const modelConfigIdRef = useRef(options.modelConfigId);
  modelConfigIdRef.current = options.modelConfigId;

  // SSE 流中的 error 事件（AI SDK 默认只 console.error，不设置 error 状态）
  const [sseError, setSseError] = useState<Error | null>(null);

  // 创建带 lastEventId 跟踪的 fetch
  const trackingFetchRef = useRef(createTrackingFetch());

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat/stream',
        credentials: 'include',
        body: {
          get conversationId() {
            return options.conversationId ?? null;
          },
          get modelConfigId() {
            return modelConfigIdRef.current ?? undefined;
          },
        } as Record<string, unknown>,
        fetch: trackingFetchRef.current.fetch,
        prepareReconnectToStreamRequest: ({ headers: existingHeaders }) => {
          const lastId = trackingFetchRef.current.getLastEventId();
          if (!lastId) return {};
          // 在重连请求中注入 Last-Event-ID header
          const headers = new Headers(existingHeaders);
          headers.set('Last-Event-ID', lastId);
          return { headers };
        },
      }),
    // 仅 conversationId 变化时重建 transport
    // modelConfigId 通过 ref 跟踪，不触发重建
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options.conversationId],
  );

  const result = useAISDKChat({
    transport,
    messages: options.initialMessages,
    onError: (error) => {
      // 捕获 SSE 流中的 error 事件，设置到状态中供 UI 展示
      setSseError(error);
    },
  });

  // HTTP 错误时 AI SDK 会设置 error 状态，SSE 错误通过 sseError 捕获
  // 合并两者：优先使用 AI SDK 的 error（HTTP 错误），其次使用 sseError（流中错误）
  const combinedError = result.error ?? sseError ?? undefined;

  // 新发送时清除 SSE 错误
  const originalSendMessage = result.sendMessage;
  const sendMessage = useCallback(
    (...args: Parameters<typeof originalSendMessage>) => {
      setSseError(null);
      trackingFetchRef.current.resetLastEventId();
      return originalSendMessage(...args);
    },
    [originalSendMessage],
  );

  const originalRegenerate = result.regenerate;
  const regenerate = useCallback(
    (...args: Parameters<typeof originalRegenerate>) => {
      setSseError(null);
      trackingFetchRef.current.resetLastEventId();
      return originalRegenerate(...args);
    },
    [originalRegenerate],
  );

  return {
    ...result,
    error: combinedError,
    sendMessage,
    regenerate,
  };
}
