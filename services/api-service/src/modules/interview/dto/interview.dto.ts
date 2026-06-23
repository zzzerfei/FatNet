import { z } from 'zod';

const jsonValue: z.ZodType<unknown> = z.any();

// ── 会话 ──

export const createSessionSchema = z.object({
  directionCode: z.string().min(1),
  resumeId: z.string().optional(),
  jdText: z.string().optional(),
});

export type CreateSessionDto = z.infer<typeof createSessionSchema>;

export const chatMessageSchema = z.object({
  content: z.string().min(1),
});

export type ChatMessageDto = z.infer<typeof chatMessageSchema>;

// ── Dashboard ──

export const historyQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  directionCode: z.string().optional(),
});

export type HistoryQueryDto = z.infer<typeof historyQuerySchema>;

export const trendQuerySchema = z.object({
  directionCode: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type TrendQueryDto = z.infer<typeof trendQuerySchema>;

// ── 管理后台 DTO ──

export const createDirectionSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  categoryCode: z.string().min(1),
  icon: z.string().optional(),
  color: z.string().optional(),
  promptId: z.string().optional(),
  knowledgeMap: jsonValue,
  scoringDimensions: jsonValue,
  levelRules: jsonValue,
  minRounds: z.number().int().min(1).optional(),
  maxRounds: z.number().int().min(1).optional(),
  maxProbe: z.number().int().min(0).optional(),
  timeout: z.number().int().min(30).optional(),
  sortOrder: z.number().int().optional(),
});

export type CreateDirectionDto = z.infer<typeof createDirectionSchema>;

export const updateDirectionSchema = z.object({
  name: z.string().optional(),
  categoryCode: z.string().optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
  promptId: z.string().optional(),
  knowledgeMap: jsonValue.optional(),
  scoringDimensions: jsonValue.optional(),
  levelRules: jsonValue.optional(),
  minRounds: z.number().int().min(1).optional(),
  maxRounds: z.number().int().min(1).optional(),
  maxProbe: z.number().int().min(0).optional(),
  timeout: z.number().int().min(30).optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export type UpdateDirectionDto = z.infer<typeof updateDirectionSchema>;

export const createCategorySchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  icon: z.string().optional(),
  sortOrder: z.number().int().optional(),
});

export type CreateCategoryDto = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = z.object({
  name: z.string().optional(),
  icon: z.string().optional(),
  sortOrder: z.number().int().optional(),
  enabled: z.boolean().optional(),
});

export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>;

export const createPromptSchema = z.object({
  type: z.string().min(1),
  name: z.string().min(1),
  content: z.string().min(1),
  variables: jsonValue.optional(),
  version: z.number().int().optional(),
});

export type CreatePromptDto = z.infer<typeof createPromptSchema>;

export const updatePromptSchema = z.object({
  name: z.string().optional(),
  content: z.string().optional(),
  variables: jsonValue.optional(),
  version: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export type UpdatePromptDto = z.infer<typeof updatePromptSchema>;

export const createFollowupRuleSchema = z.object({
  priority: z.number().int(),
  enabled: z.boolean().optional(),
  correctnessMin: z.number().optional(),
  correctnessMax: z.number().optional(),
  depthLevels: jsonValue.optional(),
  completenessMin: z.number().optional(),
  completenessMax: z.number().optional(),
  expressionClarity: jsonValue.optional(),
  phases: jsonValue.optional(),
  strategy: z.string().min(1),
  defaultTone: z.string().optional(),
  instructionTemplate: z.string().min(1),
});

export type CreateFollowupRuleDto = z.infer<typeof createFollowupRuleSchema>;

export const updateFollowupRuleSchema = z.object({
  priority: z.number().int().optional(),
  enabled: z.boolean().optional(),
  correctnessMin: z.number().optional(),
  correctnessMax: z.number().optional(),
  depthLevels: jsonValue.optional(),
  completenessMin: z.number().optional(),
  completenessMax: z.number().optional(),
  expressionClarity: jsonValue.optional(),
  phases: jsonValue.optional(),
  strategy: z.string().optional(),
  defaultTone: z.string().optional(),
  instructionTemplate: z.string().optional(),
});

export type UpdateFollowupRuleDto = z.infer<typeof updateFollowupRuleSchema>;

export const createToneRuleSchema = z.object({
  priority: z.number().int(),
  enabled: z.boolean().optional(),
  recentAvgMin: z.number().optional(),
  recentAvgMax: z.number().optional(),
  phase: jsonValue.optional(),
  tone: z.string().min(1),
});

export type CreateToneRuleDto = z.infer<typeof createToneRuleSchema>;

export const updateToneRuleSchema = z.object({
  priority: z.number().int().optional(),
  enabled: z.boolean().optional(),
  recentAvgMin: z.number().optional(),
  recentAvgMax: z.number().optional(),
  phase: jsonValue.optional(),
  tone: z.string().optional(),
});

export type UpdateToneRuleDto = z.infer<typeof updateToneRuleSchema>;

export const updatePhaseConfigSchema = z.object({
  displayName: z.string().optional(),
  roundStart: z.number().int().optional(),
  roundEnd: z.number().int().optional(),
  difficulty: z.string().optional(),
  instruction: z.string().optional(),
  sortOrder: z.number().int().optional(),
  enabled: z.boolean().optional(),
});

export type UpdatePhaseConfigDto = z.infer<typeof updatePhaseConfigSchema>;

export const createModelConfigSchema = z.object({
  scene: z.string().min(1),
  model: z.string().min(1),
  temperature: z.number().optional(),
  maxTokens: z.number().int().optional(),
  topP: z.number().optional(),
  frequencyPenalty: z.number().optional(),
  enabled: z.boolean().optional(),
});

export type CreateModelConfigDto = z.infer<typeof createModelConfigSchema>;

export const updateModelConfigSchema = z.object({
  model: z.string().optional(),
  temperature: z.number().optional(),
  maxTokens: z.number().int().optional(),
  topP: z.number().optional(),
  frequencyPenalty: z.number().optional(),
  enabled: z.boolean().optional(),
});

export type UpdateModelConfigDto = z.infer<typeof updateModelConfigSchema>;

// ── 系统配置 ──

export const createSystemConfigSchema = z.object({
  configKey: z.string().min(1),
  configValue: z.string().min(1),
  description: z.string().optional(),
});

export type CreateSystemConfigDto = z.infer<typeof createSystemConfigSchema>;

export const updateSystemConfigSchema = z.object({
  configValue: z.string().optional(),
  description: z.string().optional(),
});

export type UpdateSystemConfigDto = z.infer<typeof updateSystemConfigSchema>;

// ── M02 方向管理 ──

export const directionListQuerySchema = z.object({
  status: z.enum(['active', 'inactive']).optional(),
  industry: z.string().optional(),
  category: z.string().optional(),
});
export type DirectionListQueryDto = z.infer<typeof directionListQuerySchema>;

export const createDirectionM02Schema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  industry: z.string().min(1),
  category: z.string().min(1),
  icon: z.string().optional(),
  description: z.string().optional(),
  sortOrder: z.number().int().optional(),
});
export type CreateDirectionM02Dto = z.infer<typeof createDirectionM02Schema>;

export const updateDirectionM02Schema = z.object({
  name: z.string().optional(),
  icon: z.string().optional(),
  description: z.string().optional(),
  industry: z.string().optional(),
  category: z.string().optional(),
  sortOrder: z.number().int().optional(),
});
export type UpdateDirectionM02Dto = z.infer<typeof updateDirectionM02Schema>;

export const reorderDirectionsSchema = z.object({
  items: z.array(z.object({ code: z.string(), sortOrder: z.number().int() })),
});
export type ReorderDirectionsDto = z.infer<typeof reorderDirectionsSchema>;

// ── 知识点 ──

export const createKnowledgePointSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  description: z.string().optional(),
  sortOrder: z.number().int().optional(),
});
export type CreateKnowledgePointDto = z.infer<typeof createKnowledgePointSchema>;

export const updateKnowledgePointSchema = z.object({
  name: z.string().optional(),
  category: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  description: z.string().optional(),
  sortOrder: z.number().int().optional(),
});
export type UpdateKnowledgePointDto = z.infer<typeof updateKnowledgePointSchema>;

export const reorderKnowledgePointsSchema = z.object({
  items: z.array(z.object({ id: z.string(), sortOrder: z.number().int() })),
});
export type ReorderKnowledgePointsDto = z.infer<typeof reorderKnowledgePointsSchema>;

// ── 用户方向绑定 ──

export const bindUserDirectionSchema = z.object({
  directionCode: z.string().min(1),
  targetGoal: z.string().optional(),
  deadline: z.string().optional(),
  isPrimary: z.boolean().optional(),
});
export type BindUserDirectionDto = z.infer<typeof bindUserDirectionSchema>;

export const updateUserDirectionSchema = z.object({
  targetGoal: z.string().optional(),
  deadline: z.string().optional(),
});
export type UpdateUserDirectionDto = z.infer<typeof updateUserDirectionSchema>;

// ── M03 面试模式 ──

export const createModeSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  durationMin: z.number().int().min(1),
  durationMax: z.number().int().min(1),
  promptTemplateId: z.string().optional(),
  scoringRuleId: z.string().optional(),
  directionIds: z.array(z.string()).optional(),
  status: z.enum(['active', 'draft']).optional(),
  isDefault: z.boolean().optional(),
});
export type CreateModeDto = z.infer<typeof createModeSchema>;

export const updateModeSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  durationMin: z.number().int().min(1).optional(),
  durationMax: z.number().int().min(1).optional(),
  promptTemplateId: z.string().optional(),
  scoringRuleId: z.string().optional(),
  status: z.enum(['active', 'draft']).optional(),
  isDefault: z.boolean().optional(),
});
export type UpdateModeDto = z.infer<typeof updateModeSchema>;

export const updateModeDirectionsSchema = z.object({
  directionIds: z.array(z.string()),
});
export type UpdateModeDirectionsDto = z.infer<typeof updateModeDirectionsSchema>;

// ── M03 系统提示词 ──

const variableDefSchema = z.object({
  name: z.string(),
  description: z.string(),
  example: z.string(),
});

export const createSystemPromptSchema = z.object({
  name: z.string().min(1),
  personaPrompt: z.string().optional(),
  questioningPrompt: z.string().optional(),
  followupPrompt: z.string().optional(),
  scoringPrompt: z.string().optional(),
  closingPrompt: z.string().optional(),
  reverseAskPrompt: z.string().optional(),
  variables: z.array(variableDefSchema).optional(),
  directionIds: z.array(z.string()).optional(),
  status: z.enum(['draft', 'active']).optional(),
});
export type CreateSystemPromptDto = z.infer<typeof createSystemPromptSchema>;

export const updateSystemPromptSchema = z.object({
  name: z.string().optional(),
  personaPrompt: z.string().optional(),
  questioningPrompt: z.string().optional(),
  followupPrompt: z.string().optional(),
  scoringPrompt: z.string().optional(),
  closingPrompt: z.string().optional(),
  reverseAskPrompt: z.string().optional(),
  variables: z.array(variableDefSchema).optional(),
  status: z.enum(['draft', 'active']).optional(),
});
export type UpdateSystemPromptDto = z.infer<typeof updateSystemPromptSchema>;

export const updatePromptDirectionsSchema = z.object({
  directionIds: z.array(z.string()),
});
export type UpdatePromptDirectionsDto = z.infer<typeof updatePromptDirectionsSchema>;

export const previewPromptSchema = z.object({
  variables: z.record(z.string()),
});
export type PreviewPromptDto = z.infer<typeof previewPromptSchema>;

// ── M04 评分规则 ──

const scoringDimensionSchema = z.object({
  name: z.string().min(1),
  weight: z.number().min(0).max(1),
  descriptions: z.object({
    1: z.string(),
    3: z.string(),
    5: z.string(),
  }),
});

const gradeThresholdsSchema = z.object({
  excellent: z.number().int().min(0).max(100),
  good: z.number().int().min(0).max(100),
  pass: z.number().int().min(0).max(100),
  fail: z.number().int().min(0).max(100),
});

export const createScoringRuleSchema = z.object({
  name: z.string().min(1),
  dimensions: z.array(scoringDimensionSchema).min(1),
  gradeThresholds: gradeThresholdsSchema,
  passScore: z.number().int().min(0).max(100).default(60),
  directionIds: z.array(z.string()).optional(),
  status: z.enum(['active', 'draft']).optional(),
  isDefault: z.boolean().optional(),
});
export type CreateScoringRuleDto = z.infer<typeof createScoringRuleSchema>;

export const updateScoringRuleSchema = z.object({
  name: z.string().optional(),
  dimensions: z.array(scoringDimensionSchema).optional(),
  gradeThresholds: gradeThresholdsSchema.optional(),
  passScore: z.number().int().min(0).max(100).optional(),
  status: z.enum(['active', 'draft']).optional(),
});
export type UpdateScoringRuleDto = z.infer<typeof updateScoringRuleSchema>;

export const updateScoringRuleDirectionsSchema = z.object({
  directionIds: z.array(z.string()),
});
export type UpdateScoringRuleDirectionsDto = z.infer<typeof updateScoringRuleDirectionsSchema>;

export const scoringRuleListQuerySchema = z.object({
  directionCode: z.string().optional(),
  status: z.enum(['active', 'draft']).optional(),
});
export type ScoringRuleListQueryDto = z.infer<typeof scoringRuleListQuerySchema>;

// ── M04 Wrapup ──

const wrapupScoreSchema = z.object({
  knowledgePointId: z.string().nullable(),
  dimension: z.string(),
  score: z.number().int().min(1).max(5),
  feedback: z.string().nullable().optional(),
});

export const wrapupSchema = z.object({
  scores: z.array(wrapupScoreSchema),
  overallScore: z.number().min(0).max(100),
  topicsCovered: z.array(z.string()),
  topicsWeak: z.array(z.string()),
  endReason: z.enum([
    'coverage_reached',
    'time_limit',
    'user_initiated',
    'user_ended',
    'max_rounds',
  ]),
});
export type WrapupDto = z.infer<typeof wrapupSchema>;
