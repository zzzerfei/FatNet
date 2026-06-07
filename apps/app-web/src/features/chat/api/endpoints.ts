export const CHAT = {
  conversations: '/chat/conversations',
  conversation: (id: string) => `/chat/conversations/${id}`,
  messages: (id: string) => `/chat/conversations/${id}/messages`,
  message: (id: string) => `/chat/messages/${id}`,
  stream: '/chat/stream',
  availableModels: '/chat/available-models',
} as const;
