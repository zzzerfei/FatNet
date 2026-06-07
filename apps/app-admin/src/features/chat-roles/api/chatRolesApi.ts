import { apiClient } from '@fatnet/http-client';
import { CHAT_ROLES } from './endpoints';
import type { ChatRoleItem, CreateChatRoleInput, UpdateChatRoleInput } from './types';

export async function fetchChatRoles(): Promise<ChatRoleItem[]> {
  const { data } = await apiClient.get<{ success: boolean; data: ChatRoleItem[] }>(
    CHAT_ROLES.list,
  );
  return data.data;
}

export async function createChatRole(input: CreateChatRoleInput): Promise<ChatRoleItem> {
  const { data } = await apiClient.post<{ success: boolean; data: ChatRoleItem }>(
    CHAT_ROLES.list,
    input,
  );
  return data.data;
}

export async function updateChatRole(
  id: string,
  input: UpdateChatRoleInput,
): Promise<ChatRoleItem> {
  const { data } = await apiClient.patch<{ success: boolean; data: ChatRoleItem }>(
    CHAT_ROLES.role(id),
    input,
  );
  return data.data;
}

export async function deleteChatRole(id: string): Promise<void> {
  await apiClient.delete(CHAT_ROLES.role(id));
}
