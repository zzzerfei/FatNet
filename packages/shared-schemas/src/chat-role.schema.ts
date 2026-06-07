import { z } from 'zod';

export const ChatRoleSchema = z.object({
  id: z.string(),
  name: z.string().min(1, '角色名称不能为空').max(50, '角色名称最长 50 个字符'),
  promptKey: z.string().min(1, '请选择绑定的提示词'),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type ChatRole = z.infer<typeof ChatRoleSchema>;

export const CreateChatRoleSchema = ChatRoleSchema.pick({
  name: true,
  promptKey: true,
}).extend({
  name: z.string().min(1, '角色名称不能为空').max(50, '角色名称最长 50 个字符'),
  promptKey: z.string().min(1, '请选择绑定的提示词'),
});

export type CreateChatRoleInput = z.infer<typeof CreateChatRoleSchema>;

export const UpdateChatRoleSchema = ChatRoleSchema.pick({
  name: true,
  promptKey: true,
  isActive: true,
  sortOrder: true,
}).partial();

export type UpdateChatRoleInput = z.infer<typeof UpdateChatRoleSchema>;
