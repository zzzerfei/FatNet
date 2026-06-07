export const MODEL_URLS = {
  list: '/models',
  detail: (id: string) => `/models/${id}`,
} as const;