import { apiClient } from '@fatnet/http-client';
import { PROMPT_URLS } from './endpoints';
import type {
  PromptListResponse,
  PromptTemplate,
  CreatePromptInput,
  UpdatePromptInput,
} from '@fatnet/shared-schemas';

export async function fetchPromptList(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
}): Promise<PromptListResponse> {
  const { data } = await apiClient.get<{ success: boolean; data: PromptListResponse }>(
    PROMPT_URLS.list,
    { params },
  );
  return data.data;
}

export async function fetchPromptById(id: string): Promise<PromptTemplate> {
  const { data } = await apiClient.get<{ success: boolean; data: PromptTemplate }>(
    PROMPT_URLS.detail(id),
  );
  return data.data;
}

export async function createPrompt(input: CreatePromptInput): Promise<PromptTemplate> {
  const { data } = await apiClient.post<{ success: boolean; data: PromptTemplate }>(
    PROMPT_URLS.list,
    input,
  );
  return data.data;
}

export async function updatePrompt(id: string, input: UpdatePromptInput): Promise<PromptTemplate> {
  const { data } = await apiClient.patch<{ success: boolean; data: PromptTemplate }>(
    PROMPT_URLS.detail(id),
    input,
  );
  return data.data;
}

export async function deletePrompt(id: string): Promise<void> {
  await apiClient.delete(PROMPT_URLS.detail(id));
}
