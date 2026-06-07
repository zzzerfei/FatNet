// 类型导出
export type { FormattedMessage } from './types';

// 纯工具函数
export { formatMessage, buildConversationTitle } from './message-utils';

// 流式聊天 hooks（基于 Vercel AI SDK）
export { useChat, extractMessageText } from './use-chat';
export type { UseChatOptions } from './use-chat';

// 美化 hooks
export { useBeautify } from './use-beautify';
export { useInputHistory } from './use-input-history';

// 语音 hooks
export { useVoiceRecorder, encodeWAV } from './hooks/use-voice-recorder';
export type { RecorderState, UseVoiceRecorderOptions, UseVoiceRecorderReturn } from './hooks/use-voice-recorder';
export { useTts } from './hooks/use-tts';
export type { TtsAudioState, UseTtsReturn } from './hooks/use-tts';

// ChatView 拆分 hooks
export { useChatSession } from './hooks/use-chat-session';
export type { UseChatSessionOptions, UseChatSessionReturn } from './hooks/use-chat-session';
export { useChatStream } from './hooks/use-chat-stream';
export type { UseChatStreamOptions, UseChatStreamReturn } from './hooks/use-chat-stream';
export { useStreamRetry } from './hooks/use-stream-retry';
export type { UseStreamRetryOptions, UseStreamRetryReturn } from './hooks/use-stream-retry';
export { useDisplayMessages } from './hooks/use-display-messages';
export type { DisplayMessage, UseDisplayMessagesOptions } from './hooks/use-display-messages';
export { useChatAttachments } from './hooks/use-chat-attachments';
export type { AttachmentItem, BlockModalState, UseChatAttachmentsOptions, UseChatAttachmentsReturn } from './hooks/use-chat-attachments';
export { useChatVoice } from './hooks/use-chat-voice';
export type { UseChatVoiceOptions, UseChatVoiceReturn } from './hooks/use-chat-voice';
export { useChatActions } from './hooks/use-chat-actions';
export type { UseChatActionsOptions, UseChatActionsReturn } from './hooks/use-chat-actions';

// 会话/消息查询 hooks（基于 TanStack Query）
export {
  useConversations,
  useConversation,
  useMessages,
  useMessagesFlat,
  useCreateConversation,
  useDeleteConversation,
  useAvailableModels,
  useRoles,
} from './chat-hooks';

// 标准聊天视图（集成所有功能）
export { ChatView } from './chat-view';
export type { ChatViewProps } from './chat-view';

// API 函数（标准 REST 端点）
export { fetchAvailableModels, editMessage } from './api/chat.api';
