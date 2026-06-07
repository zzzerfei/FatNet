import { apiClient } from '@fatnet/http-client';
import { CHAT_CONFIG } from './endpoints';
import type { ChatConfig, UpdateChatConfigInput, RoleItem } from './types';

export async function fetchChatConfig(): Promise<ChatConfig> {
  const { data } = await apiClient.get<{ success: boolean; data: ChatConfig }>(CHAT_CONFIG.config);
  return data.data;
}

export async function updateChatConfig(input: UpdateChatConfigInput): Promise<ChatConfig> {
  const { data } = await apiClient.put<{ success: boolean; data: ChatConfig }>(CHAT_CONFIG.config, input);
  return data.data;
}

export async function fetchChatRoles(): Promise<RoleItem[]> {
  const { data } = await apiClient.get<{ success: boolean; data: RoleItem[] }>(CHAT_CONFIG.roles);
  return data.data;
}

export type { ChatConfig, UpdateChatConfigInput, RoleItem } from './types';
