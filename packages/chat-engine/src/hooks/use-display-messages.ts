import { useMemo } from 'react';
import type { UIMessage } from '@ai-sdk/react';
import { extractMessageText } from '../use-chat';

export interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: { url: string; fileName: string; fileType: string; fileSize: number }[];
  createdAt?: Date;
  reasoningContent?: string;
  modelName?: string;
  usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number };
}

export interface UseDisplayMessagesOptions {
  messages: UIMessage[];
}

export function useDisplayMessages({ messages }: UseDisplayMessagesOptions): DisplayMessage[] {
  return useMemo(
    () =>
      messages.map((m) => {
        const msgAny = m as unknown as Record<string, unknown>;

        // SDK 创建的消息：从 parts 中提取 FileUIPart
        const fileParts = (m.parts ?? []).filter((p) => p.type === 'file') as {
          url?: string;
          filename?: string;
          mediaType?: string;
        }[];
        const sdkAttachments =
          fileParts.length > 0
            ? fileParts.map((fp) => ({
                url: fp.url || '',
                fileName: fp.filename || 'unknown',
                fileType: fp.mediaType || 'application/octet-stream',
                fileSize: 0,
              }))
            : undefined;

        // 从 parts 中提取 reasoning 内容
        const reasoningParts = (m.parts ?? []).filter((p) => p.type === 'reasoning') as {
          text?: string;
        }[];
        const reasoningContent = reasoningParts.map((p) => p.text).join('') || undefined;

        // 从 metadata 中提取 modelName
        const rawModelName =
          (m.metadata as Record<string, unknown> | undefined)?.modelName ??
          (msgAny.modelName as string | undefined);
        const modelName = typeof rawModelName === 'string' ? rawModelName : undefined;

        // 从 metadata 中提取 usage（finish 事件通过 messageMetadata 传递）
        const rawUsage = (m.metadata as Record<string, unknown> | undefined)?.usage as
          | { input_tokens?: number; output_tokens?: number; total_tokens?: number }
          | undefined;
        const usage =
          rawUsage && (rawUsage.input_tokens || rawUsage.output_tokens) ? rawUsage : undefined;

        return {
          id: m.id,
          role: m.role as 'user' | 'assistant' | 'system',
          content: extractMessageText(m),
          attachments:
            sdkAttachments ??
            (msgAny.attachments as
              | { url: string; fileName: string; fileType: string; fileSize: number }[]
              | undefined) ??
            undefined,
          createdAt: msgAny.createdAt ? new Date(msgAny.createdAt as string) : undefined,
          reasoningContent:
            reasoningContent ?? (msgAny.reasoningContent as string | undefined) ?? undefined,
          modelName,
          usage,
        };
      }),
    [messages],
  );
}
