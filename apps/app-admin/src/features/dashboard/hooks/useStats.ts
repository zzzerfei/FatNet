import { useQuery } from '@tanstack/react-query';
import { fetchStats } from '../api/dashboardApi';

export function useStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: fetchStats,
    refetchInterval: 30_000,
  });
}