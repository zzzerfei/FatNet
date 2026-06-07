export const PROMPT_REGISTRY = {
  list: '/admin/prompt-registry',
  detail: (id: string) => `/admin/prompt-registry/${id}`,
  versions: (id: string) => `/admin/prompt-registry/${id}/versions`,
  rollback: (id: string) => `/admin/prompt-registry/${id}/rollback`,
  roles: '/admin/prompt-registry/roles',
} as const;
