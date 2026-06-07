import { z } from "zod";

export const modelConfigSchema = z.object({
  id: z.string().uuid(),
  provider: z.string().min(1, "Provider 不能为空"),
  apiKeyEnc: z.string(),
  apiKeyMasked: z.string(),
  baseUrl: z.string().url("Base URL 格式无效"),
  modelName: z.string().min(1, "模型名称不能为空"),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type ModelConfig = z.infer<typeof modelConfigSchema>;

export const modelPublicSchema = modelConfigSchema.pick({
  id: true,
  provider: true,
  baseUrl: true,
  modelName: true,
});

export type ModelPublic = z.infer<typeof modelPublicSchema>;

export const createModelSchema = z.object({
  provider: z.string().min(1, "Provider 不能为空"),
  apiKey: z.string().min(1, "API Key 不能为空"),
  baseUrl: z.string().url("Base URL 格式无效"),
  modelName: z.string().min(1, "模型名称不能为空"),
});

export type CreateModelInput = z.infer<typeof createModelSchema>;

export const updateModelSchema = createModelSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type UpdateModelInput = z.infer<typeof updateModelSchema>;