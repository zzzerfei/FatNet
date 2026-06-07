import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchSiteConfig, updateSiteConfig } from '../api/settingsApi';
import type { UpdateSiteConfigInput } from '../api/settingsApi';

export function useSiteConfig() {
  return useQuery({
    queryKey: ['siteConfig'],
    queryFn: fetchSiteConfig,
    staleTime: 60_000,
  });
}

export function useUpdateSiteConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateSiteConfigInput) => updateSiteConfig(input),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siteConfig'] });
      toast.success('站点配置已更新');
    },

    onError: (error) => {
      toast.error((error as Error).message || '更新失败');
    },
  });
}