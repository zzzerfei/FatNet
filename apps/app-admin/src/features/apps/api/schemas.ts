import { z } from 'zod';

export const appFormSchema = z.object({
  name: z.string().min(1, '应用名称不能为空').max(50, '最多50字'),
  route: z.string().min(1, '路由标识不能为空').regex(/^[a-z0-9-]+$/, '仅支持小写字母、数字和连字符'),
  description: z.string().max(200, '描述最多200字').optional().default(''),
});

export type AppFormInput = z.infer<typeof appFormSchema>;