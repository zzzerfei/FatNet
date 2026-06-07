import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@fatnet/http-client';

export interface FeatureFlags {
  tts: boolean;
}

export function useFeatureFlags() {
  return useQuery({
    queryKey: ['health', 'features'],
    queryFn: async (): Promise<FeatureFlags> => {
      const { data } = await apiClient.get<{
        features?: { tts: boolean };
      }>('/health');
      return { tts: data.features?.tts ?? false };
    },
    staleTime: 60_000,
  });
}
