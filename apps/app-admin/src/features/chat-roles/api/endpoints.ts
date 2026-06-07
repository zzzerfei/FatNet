import { ADMIN } from '@fatnet/shared-schemas';

export const CHAT_ROLES = {
  list: `${ADMIN.chatConfig}/roles`,
  role: (id: string) => `${ADMIN.chatConfig}/roles/${id}`,
} as const;
