export const INTERVIEW = {
  // 会话
  createSession: '/interview/session/create',
  session: (id: string) => `/interview/session/${id}`,
  startSession: (id: string) => `/interview/session/${id}/start`,
  pauseSession: (id: string) => `/interview/session/${id}/pause`,
  resumeSession: (id: string) => `/interview/session/${id}/resume`,
  endSession: (id: string) => `/interview/session/${id}/end`,
  endChatSession: (id: string) => `/interview/session/${id}/end-chat`,
  chatSession: (id: string) => `/interview/session/${id}/chat`,

  // Dashboard
  dashboard: '/interview/dashboard',
  dashboardFull: '/interview/dashboard/full',
  directions: '/interview/directions',
  checkin: '/interview/checkin',
  goal: '/interview/goal',
  history: '/interview/history',
  trend: '/interview/trend',

  // User Direction
  generateDirection: '/interview/direction/generate',
  userDirection: '/interview/direction/user',
  deleteUserDirection: (id: string) => `/interview/direction/user/${id}`,

  // M02 方向管理（用户端）
  directionList: '/interview/direction/list',
  directionDetail: (code: string) => `/interview/direction/${code}`,
  userDirections: '/interview/user-directions',
  userDirectionBind: (id: string) => `/interview/user-directions/${id}`,
  userDirectionPrimary: (id: string) => `/interview/user-directions/${id}/primary`,

  // M02 方向管理（管理端）
  adminDirectionCreateM02: '/interview/admin/directions/m02',
  adminDirectionUpdateM02: (code: string) => `/interview/admin/directions/${code}/m02`,
  adminDirectionDeleteM02: (code: string) => `/interview/admin/directions/${code}/m02`,
  adminDirectionToggleM02: (code: string) => `/interview/admin/directions/${code}/toggle-m02`,
  adminDirectionReorder: '/interview/admin/directions/reorder',
  adminKnowledgePoints: (code: string) => `/interview/admin/directions/${code}/knowledge-points`,
  adminKnowledgePoint: (code: string, id: string) => `/interview/admin/directions/${code}/knowledge-points/${id}`,
  adminKnowledgePointsReorder: (code: string) => `/interview/admin/directions/${code}/knowledge-points/reorder`,

  // Admin
  adminDirections: '/interview/admin/directions',
  adminDirection: (id: string) => `/interview/admin/directions/${id}`,
  adminToggleDirection: (id: string) => `/interview/admin/directions/${id}/toggle`,
  adminCategories: '/interview/admin/categories',
  adminCategory: (id: string) => `/interview/admin/categories/${id}`,
  adminPrompts: '/interview/admin/prompts',
  adminPrompt: (id: string) => `/interview/admin/prompts/${id}`,
  adminFollowupRules: '/interview/admin/followup-rules',
  adminFollowupRule: (id: string) => `/interview/admin/followup-rules/${id}`,
  adminToneRules: '/interview/admin/tone-rules',
  adminToneRule: (id: string) => `/interview/admin/tone-rules/${id}`,
  adminPhaseConfigs: '/interview/admin/phase-configs',
  adminPhaseConfig: (id: string) => `/interview/admin/phase-configs/${id}`,
  adminModelConfigs: '/interview/admin/model-configs',
  adminModelConfig: (id: string) => `/interview/admin/model-configs/${id}`,
  adminAnalyticsOverview: '/interview/admin/analytics/overview',
  adminAnalyticsTrend: '/interview/admin/analytics/trend',
  adminAnalyticsUser: (id: string) => `/interview/admin/analytics/user/${id}`,
  adminSystemConfigs: '/interview/admin/system-configs',
  adminSystemConfig: (id: string) => `/interview/admin/system-configs/${id}`,

  // M03 面试模式
  adminModes: '/interview/admin/modes',
  adminMode: (id: string) => `/interview/admin/modes/${id}`,
  adminModeDirections: (id: string) => `/interview/admin/modes/${id}/directions`,
  clientModes: '/interview/modes',

  // M03 系统提示词
  adminSystemPrompts: '/interview/admin/system-prompts',
  adminSystemPrompt: (id: string) => `/interview/admin/system-prompts/${id}`,
  adminSystemPromptDirections: (id: string) => `/interview/admin/system-prompts/${id}/directions`,
  adminSystemPromptPreview: (id: string) => `/interview/admin/system-prompts/${id}/preview`,

  // M04 评分规则
  adminScoringRules: '/interview/admin/scoring-rules',
  adminScoringRule: (id: string) => `/interview/admin/scoring-rules/${id}`,
  adminScoringRuleDirections: (id: string) => `/interview/admin/scoring-rules/${id}/directions`,

  // M04 Wrapup
  wrapupSession: (id: string) => `/interview/session/${id}/wrapup`,
} as const;
