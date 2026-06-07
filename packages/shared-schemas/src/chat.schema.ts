import { z } from 'zod';

export const MessageRole = {
  System: 'system',
  User: 'user',
  Assistant: 'assistant',
  Tool: 'tool',
} as const;

export type MessageRole = (typeof MessageRole)[keyof typeof MessageRole];

export const messageRoleSchema = z.enum(['system', 'user', 'assistant', 'tool']);

export const messageSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  role: messageRoleSchema,
  content: z.string().min(1),
  attachments: z
    .array(
      z.object({
        url: z.string(),
        fileName: z.string(),
        fileType: z.string(),
        fileSize: z.number(),
        parsedText: z.string().nullable().optional(),
      }),
    )
    .nullable()
    .optional(),
  tokens: z.number().int().nullable().optional(),
  modelConfigId: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
});

export type Message = z.infer<typeof messageSchema>;

export const conversationSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  userId: z.string().uuid(),
  modelConfigId: z.string().uuid().nullable().optional(),
  summary: z.string().nullable().optional(),
  summaryMessageId: z.string().nullable().optional(),
  pinned: z.boolean().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  messages: z.array(messageSchema).optional(),
});

export type Conversation = z.infer<typeof conversationSchema>;

export const createConversationSchema = z.object({
  title: z.string().min(1, '标题不能为空').default('新对话'),
  modelConfigId: z.string().uuid().optional(),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;

export const createMessageSchema = z.object({
  conversationId: z.string().uuid(),
  role: messageRoleSchema,
  content: z.string().min(1, '消息内容不能为空'),
});

export type CreateMessageInput = z.infer<typeof createMessageSchema>;

export const conversationListResponseSchema = z.object({
  items: z.array(conversationSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
  totalPages: z.number(),
});

export type ConversationListResponse = z.infer<typeof conversationListResponseSchema>;

export const streamChatSchema = z.object({
  conversationId: z.string().uuid().nullable().optional(),
  messages: z
    .array(
      z.object({
        role: z.string(),
        content: z.string(),
      }),
    )
    .min(1, '消息列表不能为空'),
  modelConfigId: z.string().nullable().optional(),
  promptKey: z.string().optional(),
  attachments: z
    .array(
      z.object({
        url: z.string(),
        fileName: z.string(),
        fileType: z.string(),
        fileSize: z.number(),
      }),
    )
    .optional(),
});

export type StreamChatInput = z.infer<typeof streamChatSchema>;

export const modelItemSchema = z.object({
  id: z.string(),
  provider: z.string(),
  modelName: z.string(),
  source: z.enum(['system', 'personal']),
  displayName: z.string().optional(),
  isConfigured: z.boolean().optional(),
  supportsVision: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});

export type ModelItem = z.infer<typeof modelItemSchema>;

export const availableModelsSchema = z.object({
  system: z.array(modelItemSchema),
  personal: z.array(modelItemSchema),
});

export type AvailableModels = z.infer<typeof availableModelsSchema>;

export const editMessageSchema = z.object({
  content: z.string().min(1, '消息内容不能为空'),
  modelConfigId: z.string().nullable().optional(),
  conversationId: z.string().uuid().optional(),
});

export type EditMessageInput = z.infer<typeof editMessageSchema>;

export const updateConversationTitleSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(100, '标题不能超过100个字符'),
});

export type UpdateConversationTitleInput = z.infer<typeof updateConversationTitleSchema>;
