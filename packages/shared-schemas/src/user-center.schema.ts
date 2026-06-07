import { z } from 'zod';

export const userModelConfigSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  provider: z.string(),
  apiKeyEnc: z.string(),
  apiKeyMasked: z.string(),
  baseUrl: z.string(),
  modelName: z.string(),
  label: z.string().nullable(),
  isActive: z.boolean(),
  isDefault: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type UserModelConfig = z.infer<typeof userModelConfigSchema>;

export const userModelConfigListResponseSchema = z.object({
  items: z.array(userModelConfigSchema),
  total: z.number(),
});

export type UserModelConfigListResponse = z.infer<typeof userModelConfigListResponseSchema>;

export const createUserModelConfigSchema = z.object({
  provider: z.string().min(1, 'Provider 不能为空'),
  apiKey: z.string().min(1, 'API Key 不能为空'),
  baseUrl: z.string().min(1, 'Base URL 不能为空'),
  modelName: z.string().min(1, '模型名称不能为空'),
  label: z.string().max(50, '标签最多50字').optional(),
});

export type CreateUserModelConfigInput = z.infer<typeof createUserModelConfigSchema>;

export const updateUserModelConfigSchema = createUserModelConfigSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type UpdateUserModelConfigInput = z.infer<typeof updateUserModelConfigSchema>;

export const modelStatsSchema = z.object({
  modelName: z.string(),
  provider: z.string(),
  callCount: z.number(),
  totalTokens: z.number(),
  estimatedCost: z.number(),
  estimatedCostUnit: z.string(),
});

export type ModelStats = z.infer<typeof modelStatsSchema>;

export const userStatsSchema = z.object({
  totalCalls: z.number(),
  totalTokens: z.number(),
  todayCalls: z.number(),
  todayTokens: z.number(),
  byModel: z.array(modelStatsSchema),
  totalEstimatedCost: z.number(),
  totalEstimatedCostUnit: z.string(),
});

export type UserStats = z.infer<typeof userStatsSchema>;

export const updateProfileSchema = z.object({
  name: z.string().min(1, '姓名不能为空').max(50, '最多50字').optional(),
  avatarUrl: z.string().max(500, '头像地址最多500字').optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
