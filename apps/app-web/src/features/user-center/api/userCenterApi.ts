import { apiClient } from '@fatnet/http-client';
import { USER_CENTER } from './endpoints';
import type {
  UserProfile,
  UserModelConfigListResponse,
  UserModelConfig,
  UserStats,
  CreateUserModelConfigInput,
  UpdateUserModelConfigInput,
  UpdateProfileInput,
} from './types';

export async function fetchProfile(): Promise<UserProfile> {
  const { data } = await apiClient.get<{ success: boolean; data: UserProfile }>(
    USER_CENTER.profile,
  );
  return data.data;
}

export async function updateProfile(input: UpdateProfileInput): Promise<UserProfile> {
  const { data } = await apiClient.patch<{ success: boolean; data: UserProfile }>(
    USER_CENTER.profile,
    input,
  );
  return data.data;
}

export async function fetchModelConfigs(): Promise<UserModelConfigListResponse> {
  const { data } = await apiClient.get<{ success: boolean; data: UserModelConfigListResponse }>(
    USER_CENTER.modelConfigs,
  );
  return data.data;
}

export async function createModelConfig(
  input: CreateUserModelConfigInput,
): Promise<UserModelConfig> {
  const { data } = await apiClient.post<{ success: boolean; data: UserModelConfig }>(
    USER_CENTER.modelConfigs,
    input,
  );
  return data.data;
}

export async function updateModelConfig(
  id: string,
  input: UpdateUserModelConfigInput,
): Promise<UserModelConfig> {
  const { data } = await apiClient.patch<{ success: boolean; data: UserModelConfig }>(
    USER_CENTER.modelConfig(id),
    input,
  );
  return data.data;
}

export async function deleteModelConfig(id: string): Promise<void> {
  await apiClient.delete(USER_CENTER.modelConfig(id));
}

export async function setDefaultModelConfig(
  id: string,
): Promise<{ id: string; isDefault: boolean }> {
  const { data } = await apiClient.patch<{
    success: boolean;
    data: { id: string; isDefault: boolean };
  }>(USER_CENTER.setDefaultModelConfig(id));
  return data.data;
}

export async function fetchStats(): Promise<UserStats> {
  const { data } = await apiClient.get<{ success: boolean; data: UserStats }>(USER_CENTER.stats);
  return data.data;
}

export async function deleteAccount(): Promise<void> {
  await apiClient.delete(USER_CENTER.account);
}
