import { useState, useRef, useCallback } from 'react';
import { sse } from '@fatnet/http-client';
import { INTERVIEW } from '../api/endpoints';

interface ScoringData {
  knowledgePointId: string | null;
  scores: { dimension: string; score: number; feedback?: string | null }[];
}

interface WrapupData {
  scores: {
    knowledgePointId: string | null;
    dimension: string;
    score: number;
    feedback?: string | null;
  }[];
  overallScore: number;
  topicsCovered: string[];
  topicsWeak: string[];
  endReason: string;
}

interface UseInterviewChatOptions {
  sessionId: string;
  onStreamContent: (content: string) => void;
  onError: (error: string) => void;
  onComplete: () => void;
  onScoring?: (data: ScoringData) => void;
  onWrapup?: (data: WrapupData) => void;
}

/**
 * SSE 面试聊天 hook
 *
 * M04: 适配 NestJS 转发后的统一 SSE 格式
 * - type: text-delta → 流式增量文本
 * - type: scoring → 每题维度评分结果（暂存，面试中不可见）
 * - type: wrapup → 面试结束汇总数据
 * - type: finish → SSE 流结束
 */
export function useInterviewChat({
  sessionId,
  onStreamContent,
  onError,
  onComplete,
  onScoring,
  onWrapup,
}: UseInterviewChatOptions) {
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      const abort = new AbortController();
      abortRef.current = abort;
      setStreaming(true);

      let fullContent = '';

      try {
        await sse(INTERVIEW.chatSession(sessionId), {
          body: { content },
          signal: abort.signal,
          onMessage: (data) => {
            try {
              const chunk = JSON.parse(data);
              switch (chunk.type) {
                case 'text-delta':
                  if (chunk.delta) {
                    fullContent += chunk.delta;
                    onStreamContent(fullContent);
                  }
                  break;
                case 'scoring':
                  // M04: 每题维度评分结果 — 暂存，面试中不可见
                  onScoring?.(chunk.data);
                  break;
                case 'wrapup':
                  // M04: 面试结束汇总数据
                  onWrapup?.(chunk.data);
                  break;
                case 'error':
                  onError(chunk.errorText || 'AI 服务错误');
                  break;
              }
            } catch {
              // skip invalid JSON
            }
          },
          onDone: () => {
            setStreaming(false);
            onComplete();
          },
          onError: (error) => {
            onError(error.message || 'AI 服务不可用');
            setStreaming(false);
            onComplete();
          },
        });
      } catch {
        // sse() 内部已处理 AbortError
      }
    },
    [sessionId, onStreamContent, onError, onComplete, onScoring, onWrapup],
  );

  /**
   * M04: 结束面试 — 通过 SSE 发送 end_signal 触发 AI wrapup
   * AI Service 收到 end_signal 后执行 wrapup_node，返回 wrapup 事件
   */
  const endChat = useCallback(async () => {
    const abort = new AbortController();
    abortRef.current = abort;
    setStreaming(true);

    try {
      await sse(INTERVIEW.endChatSession(sessionId), {
        signal: abort.signal,
        onMessage: (data) => {
          try {
            const chunk = JSON.parse(data);
            switch (chunk.type) {
              case 'scoring':
                onScoring?.(chunk.data);
                break;
              case 'wrapup':
                onWrapup?.(chunk.data);
                break;
              case 'error':
                onError(chunk.errorText || 'AI 服务错误');
                break;
            }
          } catch {
            // skip invalid JSON
          }
        },
        onDone: () => {
          setStreaming(false);
          onComplete();
        },
        onError: (error) => {
          onError(error.message || 'AI 服务不可用');
          setStreaming(false);
          onComplete();
        },
      });
    } catch {
      // sse() 内部已处理 AbortError
    }
  }, [sessionId, onError, onComplete, onScoring, onWrapup]);

  const stopStream = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  return { streaming, sendMessage, endChat, stopStream };
}
