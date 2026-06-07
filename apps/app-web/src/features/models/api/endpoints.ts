export const MODEL_URLS = {
  list: '/models',
  active: '/models/active',
  detail: (id: string) => `/models/${id}`,
} as const;