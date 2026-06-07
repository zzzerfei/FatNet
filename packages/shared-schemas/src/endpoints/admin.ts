export const ADMIN = {
  stats: '/admin/stats',
  users: '/admin/users',
  user: (id: string) => `/admin/users/${id}`,
  apps: '/admin/apps',
  app: (id: string) => `/admin/apps/${id}`,
  appPrompts: (id: string) => `/admin/apps/${id}/prompts`,
  appPrompt: (appId: string, promptId: string) => `/admin/apps/${appId}/prompts/${promptId}`,
  siteConfig: '/admin/site-config',
  publicSiteConfig: '/admin/site-config/public',
  chatConfig: '/admin/chat-config',
  chatConfigRoles: '/admin/chat-config/roles',
} as const;
