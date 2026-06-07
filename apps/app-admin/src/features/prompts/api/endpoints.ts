export const PROMPT_URLS = {
  list: '/prompts',
  detail: (id: string) => `/prompts/${id}`,
} as const;