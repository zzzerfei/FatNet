import { apiClient } from "@fatnet/http-client";
import { MODEL_URLS } from "./endpoints";
import type {
  ModelConfig,
  CreateModelInput,
  UpdateModelInput,
} from "@fatnet/shared-schemas";

export async function fetchModelList(): Promise<{ items: ModelConfig[] }> {
  const { data } = await apiClient.get<{ success: boolean; data: { items: ModelConfig[] } }>(
    MODEL_URLS.list,
  );
  return data.data;
}

export async function fetchModelById(id: string): Promise<ModelConfig> {
  const { data } = await apiClient.get<{ success: boolean; data: ModelConfig }>(
    MODEL_URLS.detail(id),
  );
  return data.data;
}

export async function createModel(input: CreateModelInput): Promise<ModelConfig> {
  const { data } = await apiClient.post<{ success: boolean; data: ModelConfig }>(
    MODEL_URLS.list,
    input,
  );
  return data.data;
}

export async function updateModel(
  id: string,
  input: UpdateModelInput,
): Promise<ModelConfig> {
  const { data } = await apiClient.patch<{ success: boolean; data: ModelConfig }>(
    MODEL_URLS.detail(id),
    input,
  );
  return data.data;
}

export async function deleteModel(id: string): Promise<void> {
  await apiClient.delete(MODEL_URLS.detail(id));
}