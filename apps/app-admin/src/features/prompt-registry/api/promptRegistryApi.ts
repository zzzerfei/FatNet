import { apiClient } from '@fatnet/http-client';
import { PROMPT_REGISTRY } from './endpoints';
import type {
  PromptRegistryItem,
  PromptRegistryListResponse,
  PromptRegistryVersionItem,
} from './types';
import type {
  CreatePromptRegistryInput,
  UpdatePromptRegistryInput,
} from '@fatnet/shared-schemas';

export async function fetchPromptRegistryList(params: {
  page?: number;
  pageSize?: number;
  type?: string;
  search?: string;
}): Promise<PromptRegistryListResponse> {
  const { data } = await apiClient.get<{ success: boolean; data: PromptRegistryListResponse }>(
    PROMPT_REGISTRY.list,
    { params },
  );
  return data.data;
}

export async function fetchPromptRegistryById(id: string): Promise<PromptRegistryItem> {
  const { data } = await apiClient.get<{ success: boolean; data: PromptRegistryItem }>(
    PROMPT_REGISTRY.detail(id),
  );
  return data.data;
}

export async function createPromptRegistry(input: CreatePromptRegistryInput): Promise<PromptRegistryItem> {
  const { data } = await apiClient.post<{ success: boolean; data: PromptRegistryItem }>(
    PROMPT_REGISTRY.list,
    input,
  );
  return data.data;
}

export async function updatePromptRegistry(
  id: string,
  input: UpdatePromptRegistryInput,
): Promise<PromptRegistryItem> {
  const { data } = await apiClient.patch<{ success: boolean; data: PromptRegistryItem }>(
    PROMPT_REGISTRY.detail(id),
    input,
  );
  return data.data;
}

export async function deletePromptRegistry(id: string): Promise<void> {
  await apiClient.delete(PROMPT_REGISTRY.detail(id));
}

export async function fetchPromptRegistryVersions(
  id: string,
): Promise<PromptRegistryVersionItem[]> {
  const { data } = await apiClient.get<{ success: boolean; data: PromptRegistryVersionItem[] }>(
    PROMPT_REGISTRY.versions(id),
  );
  return data.data;
}

export async function rollbackPromptRegistry(
  id: string,
  versionId: string,
): Promise<PromptRegistryItem> {
  const { data } = await apiClient.post<{ success: boolean; data: PromptRegistryItem }>(
    PROMPT_REGISTRY.rollback(id),
    { versionId },
  );
  return data.data;
}

// Re-export types
export type {
  PromptRegistryItem,
  PromptRegistryListResponse,
  PromptRegistryVersionItem,
} from './types';
