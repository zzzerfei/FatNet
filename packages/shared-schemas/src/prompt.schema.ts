import { z } from 'zod';

export const promptTemplateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, '名称不能为空'),
  content: z.string().min(1, '内容不能为空'),
  category: z.string().default('general'),
  isSystem: z.boolean().default(false),
  createdBy: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type PromptTemplate = z.infer<typeof promptTemplateSchema>;

export const createPromptSchema = promptTemplateSchema.pick({
  name: true,
  content: true,
  category: true,
});

export type CreatePromptInput = z.infer<typeof createPromptSchema>;

export const updatePromptSchema = createPromptSchema.partial();

export type UpdatePromptInput = z.infer<typeof updatePromptSchema>;

export const promptListResponseSchema = z.object({
  items: z.array(promptTemplateSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

export type PromptListResponse = z.infer<typeof promptListResponseSchema>;
