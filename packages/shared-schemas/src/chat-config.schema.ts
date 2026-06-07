import { z } from 'zod';

const FeatureConfigSchema = z.object({
  enabled: z.boolean().default(false),
  promptKey: z.string().min(1),
});

const SystemDefaultConfigSchema = z.object({
  promptKey: z.string().min(1),
});

export const ChatConfigSchema = z.object({
  beautifier: FeatureConfigSchema,
  contentFilter: FeatureConfigSchema,
  titleGenerator: FeatureConfigSchema,
  systemDefault: SystemDefaultConfigSchema,
});

export const UpdateChatConfigSchema = ChatConfigSchema;

export type FeatureConfig = z.infer<typeof FeatureConfigSchema>;
export type SystemDefaultConfig = z.infer<typeof SystemDefaultConfigSchema>;
export type ChatConfig = z.infer<typeof ChatConfigSchema>;
export type UpdateChatConfigInput = z.infer<typeof UpdateChatConfigSchema>;

/** 默认 ChatConfig */
export const DEFAULT_CHAT_CONFIG: ChatConfig = {
  beautifier: {
    enabled: false,
    promptKey: 'chat.beautifier',
  },
  contentFilter: {
    enabled: false,
    promptKey: 'chat.content-filter',
  },
  titleGenerator: {
    enabled: true,
    promptKey: 'chat.title-generator',
  },
  systemDefault: {
    promptKey: 'chat.system-default',
  },
};
