import { useQuery } from '@tanstack/react-query';
import { fetchStats } from '../api/userCenterApi';

export function useUserStats() {
  const statsQuery = useQuery({
    queryKey: ['user', 'stats'],
    queryFn: fetchStats,
    staleTime: 60 * 1000,
  });

  return {
    stats: statsQuery.data,
    isLoading: statsQuery.isLoading,
    error: statsQuery.error,
  };
}