import { useQuery } from '@tanstack/react-query';
import { fetchHomepageData } from '../api/homepageApi';

export function useHomepage() {
  return useQuery({
    queryKey: ['homepage'],
    queryFn: fetchHomepageData,
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });
}
