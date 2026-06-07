export interface ChatRoleItem {
  id: string;
  name: string;
  promptKey: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateChatRoleInput {
  name: string;
  promptKey: string;
}

export interface UpdateChatRoleInput {
  name?: string;
  promptKey?: string;
  isActive?: boolean;
  sortOrder?: number;
}
