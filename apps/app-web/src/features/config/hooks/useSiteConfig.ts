import { useQuery } from '@tanstack/react-query';
import { fetchPublicSiteConfig } from '../api/configApi';

export function usePublicSiteConfig() {
  return useQuery({
    queryKey: ['publicSiteConfig'],
    queryFn: fetchPublicSiteConfig,
    staleTime: 5 * 60 * 1000,
  });
}