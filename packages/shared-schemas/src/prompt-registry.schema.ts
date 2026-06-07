import { z } from 'zod';

// ── 枚举 ──
export const PromptType = {
  SYSTEM: 'SYSTEM',
  ROLE: 'ROLE',
  BEAUTIFIER: 'BEAUTIFIER',
  TITLE_GENERATOR: 'TITLE_GENERATOR',
  CONTENT_FILTER: 'CONTENT_FILTER',
  CUSTOM: 'CUSTOM',
} as const;

export type PromptType = (typeof PromptType)[keyof typeof PromptType];

export const PromptScope = {
  GLOBAL: 'GLOBAL',
  APP: 'APP',
} as const;

export type PromptScope = (typeof PromptScope)[keyof typeof PromptScope];

export const PromptVisibility = {
  ADMIN: 'ADMIN',
  USER: 'USER',
  ALL: 'ALL',
} as const;

export type PromptVisibility = (typeof PromptVisibility)[keyof typeof PromptVisibility];

// ── Schema ──
export const promptTypeSchema = z.enum(['SYSTEM', 'ROLE', 'BEAUTIFIER', 'TITLE_GENERATOR', 'CONTENT_FILTER', 'CUSTOM']);
export const promptScopeSchema = z.enum(['GLOBAL', 'APP']);
export const promptVisibilitySchema = z.enum(['ADMIN', 'USER', 'ALL']);

/** Key 命名规则：kebab-case 点分隔，如 chat.beautifier、role.code-assistant */
export const promptKeySchema = z
  .string()
  .min(1, 'Key 不能为空')
  .regex(/^[a-z0-9]+(\.[a-z0-9-]+)*$/, 'Key 格式应为 kebab-case 点分隔，如 chat.beautifier');

export const promptVariableSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  required: z.boolean().default(true),
});

export type PromptVariable = z.infer<typeof promptVariableSchema>;

export const createPromptRegistrySchema = z.object({
  key: promptKeySchema,
  type: promptTypeSchema,
  name: z.string().min(1, '名称不能为空').max(100),
  content: z.string().min(1, '内容不能为空'),
  variables: z.array(promptVariableSchema).optional(),
  scope: promptScopeSchema.default('GLOBAL'),
  appId: z.string().uuid().optional(),
  visibility: promptVisibilitySchema.default('ADMIN'),
  description: z.string().max(500).optional(),
  sortOrder: z.number().int().min(0).default(0),
});

export type CreatePromptRegistryInput = z.infer<typeof createPromptRegistrySchema>;

export const updatePromptRegistrySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  content: z.string().min(1).optional(),
  variables: z.array(promptVariableSchema).optional(),
  visibility: promptVisibilitySchema.optional(),
  description: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export type UpdatePromptRegistryInput = z.infer<typeof updatePromptRegistrySchema>;

export const queryPromptRegistrySchema = z.object({
  type: promptTypeSchema.optional(),
  scope: promptScopeSchema.optional(),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === 'true' ? true : v === 'false' ? false : undefined)),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type QueryPromptRegistryInput = z.infer<typeof queryPromptRegistrySchema>;

export const rollbackPromptRegistrySchema = z.object({
  versionId: z.string().uuid(),
});

export type RollbackPromptRegistryInput = z.infer<typeof rollbackPromptRegistrySchema>;

export const promptRegistryVersionSchema = z.object({
  id: z.string().uuid(),
  registryId: z.string(),
  version: z.number(),
  changeNote: z.string().nullable().optional(),
  createdBy: z.string().nullable().optional(),
  createdAt: z.string(),
});

export type PromptRegistryVersion = z.infer<typeof promptRegistryVersionSchema>;
