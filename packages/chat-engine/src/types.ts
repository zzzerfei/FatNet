/** 格式化后的消息（用于传递给 AI SDK） */
export interface FormattedMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
}
