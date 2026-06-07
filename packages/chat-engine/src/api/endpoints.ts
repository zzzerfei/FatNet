export const CHAT = {
  conversations: '/chat/conversations',
  conversation: (id: string) => `/chat/conversations/${id}`,
  messages: (id: string) => `/chat/conversations/${id}/messages`,
  message: (id: string) => `/chat/messages/${id}`,
  stream: '/api/chat/stream',
  availableModels: '/chat/available-models',
  beautify: '/chat/beautify',
  search: '/chat/search',
  togglePin: (id: string) => `/chat/conversations/${id}/pin`,
} as const;

export const USER_MODEL_CONFIGS = {
  list: '/user/model-configs',
  create: '/user/model-configs',
  update: (id: string) => `/user/model-configs/${id}`,
  delete: (id: string) => `/user/model-configs/${id}`,
  setDefault: (id: string) => `/user/model-configs/${id}/set-default`,
} as const;
