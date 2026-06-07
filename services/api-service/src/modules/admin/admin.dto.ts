import { z } from 'zod';
import { UpdateSiteConfigSchema } from '@fatnet/shared-schemas';

export const updateSiteConfigSchema = UpdateSiteConfigSchema;
export type UpdateSiteConfigInput = z.infer<typeof updateSiteConfigSchema>;

export const updateUserRoleSchema = z.object({
  role: z.enum(['user', 'admin']),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'disabled']),
});

export const userQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
});

export const createAppSchema = z.object({
  name: z.string().min(1, '应用名称不能为空'),
  route: z
    .string()
    .min(1, '路由标识不能为空')
    .regex(/^[a-z0-9-]+$/, '路由仅支持小写字母、数字和连字符'),
  description: z.string().optional(),
});

export const updateAppSchema = createAppSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type UserQueryInput = z.infer<typeof userQuerySchema>;
export type CreateAppInput = z.infer<typeof createAppSchema>;
export type UpdateAppInput = z.infer<typeof updateAppSchema>;
