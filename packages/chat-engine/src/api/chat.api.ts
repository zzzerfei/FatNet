import { apiClient } from '@fatnet/http-client';
import type {
  Conversation,
  ConversationListResponse,
  Message,
  AvailableModels,
  EditMessageInput,
} from '@fatnet/shared-schemas';
import { CHAT, USER_MODEL_CONFIGS } from './endpoints';

export async function fetchConversations(
  page: number,
  pageSize: number,
): Promise<ConversationListResponse> {
  const { data } = await apiClient.get<{ success: boolean; data: ConversationListResponse }>(
    CHAT.conversations,
    { params: { page, pageSize } },
  );
  return data.data;
}

export async function fetchConversation(id: string): Promise<Conversation> {
  const { data } = await apiClient.get<{ success: boolean; data: Conversation }>(
    CHAT.conversation(id),
  );
  return data.data;
}

export async function createConversation(
  title?: string,
  modelConfigId?: string,
): Promise<Conversation> {
  const { data } = await apiClient.post<{ success: boolean; data: Conversation }>(
    CHAT.conversations,
    { title, modelConfigId },
  );
  return data.data;
}

export async function deleteConversation(id: string): Promise<void> {
  await apiClient.delete(CHAT.conversation(id));
}

export async function fetchMessages(
  conversationId: string,
  cursor?: string,
): Promise<{ items: Message[]; cursor: string | null; hasMore: boolean }> {
  const { data } = await apiClient.get<{
    success: boolean;
    data: { items: Message[]; cursor: string | null; hasMore: boolean };
  }>(CHAT.messages(conversationId), { params: { cursor } });
  return data.data;
}

export async function fetchAvailableModels(): Promise<AvailableModels> {
  const { data } = await apiClient.get<{ success: boolean; data: AvailableModels }>(
    CHAT.availableModels,
  );
  return data.data;
}

export interface RoleOption {
  id: string;
  key: string;
  name: string;
  description?: string | null;
}

export async function fetchRoles(appId?: string): Promise<RoleOption[]> {
  const { data } = await apiClient.get<{ success: boolean; data: RoleOption[] }>('/prompts/roles', {
    params: appId ? { appId } : {},
  });
  return data.data;
}

export interface SearchResultItem {
  id: string;
  role: string;
  content: string;
  createdAt: string;
  conversationId: string;
  conversationTitle: string;
}

export interface SearchResult {
  items: SearchResultItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function searchMessages(
  query: string,
  page = 1,
  pageSize = 20,
): Promise<SearchResult> {
  const { data } = await apiClient.get<{ success: boolean; data: SearchResult }>(CHAT.search, {
    params: { q: query, page, pageSize },
  });
  return data.data;
}

export async function deleteMessage(messageId: string): Promise<void> {
  await apiClient.delete(CHAT.message(messageId));
}

export async function togglePinConversation(
  conversationId: string,
): Promise<{ id: string; pinned: boolean }> {
  const { data } = await apiClient.patch<{
    success: boolean;
    data: { id: string; pinned: boolean };
  }>(CHAT.togglePin(conversationId));
  return data.data;
}

export async function renameConversation(
  conversationId: string,
  title: string,
): Promise<{ id: string; title: string }> {
  const { data } = await apiClient.patch<{
    success: boolean;
    data: { id: string; title: string };
  }>(CHAT.conversation(conversationId), { title });
  return data.data;
}

export async function editMessage(
  messageId: string,
  input: EditMessageInput,
): Promise<{
  message: Message;
  remainingHistory: Message[];
}> {
  const { data } = await apiClient.patch<{
    success: boolean;
    data: { message: Message; remainingHistory: Message[] };
  }>(CHAT.message(messageId), input);
  return data.data;
}

/* ── User Model Configs ── */

export interface UserModelConfig {
  id: string;
  userId: string;
  provider: string;
  apiKeyEnc: string;
  apiKeyMasked: string;
  baseUrl: string;
  modelName: string;
  label: string | null;
  isActive: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserModelConfigInput {
  provider: string;
  apiKey: string;
  baseUrl: string;
  modelName: string;
  label?: string;
}

export interface UpdateUserModelConfigInput {
  provider?: string;
  apiKey?: string;
  baseUrl?: string;
  modelName?: string;
  label?: string;
  isActive?: boolean;
}

export async function fetchUserModelConfigs(): Promise<{
  items: UserModelConfig[];
  total: number;
}> {
  const { data } = await apiClient.get<{
    success: boolean;
    data: { items: UserModelConfig[]; total: number };
  }>(USER_MODEL_CONFIGS.list);
  return data.data;
}

export async function createUserModelConfig(
  input: CreateUserModelConfigInput,
): Promise<UserModelConfig> {
  const { data } = await apiClient.post<{
    success: boolean;
    data: UserModelConfig;
  }>(USER_MODEL_CONFIGS.create, input);
  return data.data;
}

export async function updateUserModelConfig(
  id: string,
  input: UpdateUserModelConfigInput,
): Promise<UserModelConfig> {
  const { data } = await apiClient.patch<{
    success: boolean;
    data: UserModelConfig;
  }>(USER_MODEL_CONFIGS.update(id), input);
  return data.data;
}

export async function deleteUserModelConfig(id: string): Promise<void> {
  await apiClient.delete(USER_MODEL_CONFIGS.delete(id));
}

export async function setDefaultUserModelConfig(
  id: string,
): Promise<{ id: string; isDefault: boolean }> {
  const { data } = await apiClient.patch<{
    success: boolean;
    data: { id: string; isDefault: boolean };
  }>(USER_MODEL_CONFIGS.setDefault(id));
  return data.data;
}
