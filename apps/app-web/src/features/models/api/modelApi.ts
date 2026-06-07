import { apiClient } from '@fatnet/http-client';
import type { ModelPublic } from '@fatnet/shared-schemas';
import { MODEL_URLS } from './endpoints';

export async function fetchActiveModels(): Promise<ModelPublic[]> {
  const { data } = await apiClient.get<{ success: boolean; data: ModelPublic[] }>(
    MODEL_URLS.active,
  );
  return data.data;
}
