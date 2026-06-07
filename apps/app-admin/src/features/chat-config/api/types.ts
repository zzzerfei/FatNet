import type { ChatConfig, UpdateChatConfigInput } from '@fatnet/shared-schemas';

export type { ChatConfig, UpdateChatConfigInput };

export interface RoleItem {
  id: string;
  key: string;
  name: string;
  type: string;
  content: string;
  visibility: string;
  isActive: boolean;
  description?: string | null;
}
