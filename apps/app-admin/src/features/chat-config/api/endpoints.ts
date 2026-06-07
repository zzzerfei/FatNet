import { ADMIN } from '@fatnet/shared-schemas';

export const CHAT_CONFIG = {
  config: ADMIN.chatConfig,
  roles: ADMIN.chatConfigRoles,
} as const;
