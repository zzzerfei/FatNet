export const USER_CENTER = {
  profile: '/user/profile',
  modelConfigs: '/user/model-configs',
  modelConfig: (id: string) => `/user/model-configs/${id}`,
  setDefaultModelConfig: (id: string) => `/user/model-configs/${id}/set-default`,
  stats: '/user/stats',
  account: '/user/account',
} as const;
