import { useQuery } from '@tanstack/react-query';
import { getResumeTemplates } from '../api/resumeApi';

export function useResumeTemplates() {
  const query = useQuery({
    queryKey: ['resumes', 'templates'],
    queryFn: getResumeTemplates,
    staleTime: 5 * 60 * 1000, // 模板不常变，缓存 5 分钟
  });

  return {
    templates: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
