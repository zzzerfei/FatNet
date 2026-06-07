import { useState, useEffect, useRef } from 'react';

interface SendPayload {
  text: string;
  files?: { type: 'file'; mediaType: string; filename: string; url: string }[];
}

interface SendOptions {
  body?: Record<string, unknown>;
}

export interface UseStreamRetryOptions {
  chatError: Error | undefined;
  status: string;
  sendMessage: (message: SendPayload, options?: SendOptions) => void;
  /** AI SDK v6 的 resumeStream，用于断连重连（基于 lastEventId 增量续传） */
  resumeStream?: () => Promise<unknown>;
  maxRetries?: number;
}

export interface UseStreamRetryReturn {
  retryCount: number;
  lastSendRef: React.MutableRefObject<{
    text: string;
    files: { type: 'file'; mediaType: string; filename: string; url: string }[];
    body: Record<string, unknown>;
  } | null>;
}

export function useStreamRetry({
  chatError,
  status,
  sendMessage,
  resumeStream,
  maxRetries = 2,
}: UseStreamRetryOptions): UseStreamRetryReturn {
  const [retryCount, setRetryCount] = useState(0);
  const lastSendRef = useRef<{
    text: string;
    files: { type: 'file'; mediaType: string; filename: string; url: string }[];
    body: Record<string, unknown>;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 监听流式错误，自动重试（指数退避）
  useEffect(() => {
    if (!chatError || status !== 'error' || !lastSendRef.current) return;
    if (retryCount >= maxRetries) return;

    const delay = Math.min(1000 * 2 ** retryCount, 4000);
    timerRef.current = setTimeout(async () => {
      // 优先使用 resumeStream（基于 lastEventId 增量续传）
      if (resumeStream) {
        try {
          await resumeStream();
          setRetryCount((c) => c + 1);
          return;
        } catch {
          // resume 失败，降级为完整重发
        }
      }

      // 降级：完整重发
      const lastSend = lastSendRef.current;
      if (!lastSend) return;
      const { text, files, body } = lastSend;
      sendMessage({ text, files: files.length > 0 ? files : undefined }, { body });
      setRetryCount((c) => c + 1);
    }, delay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [chatError?.message, status]);

  // 成功或新发送时重置重试计数
  useEffect(() => {
    if ((status === 'ready' && !chatError) || status === 'streaming') {
      setRetryCount(0);
      if (status === 'streaming') lastSendRef.current = null;
    }
  }, [status, chatError]);

  return { retryCount, lastSendRef };
}
