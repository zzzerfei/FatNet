import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { analyzeResume, getAnalysis } from '../api/resumeApi';

export function useAnalysis(resumeId: string, hasAnalysis: boolean) {
  const queryClient = useQueryClient();

  // 只在简历有分析结果时查询（后端上传后自动分析）
  const query = useQuery({
    queryKey: ['resumes', resumeId, 'analysis'],
    queryFn: () => getAnalysis(resumeId),
    enabled: !!resumeId && hasAnalysis,
    retry: false,
  });

  const analyze = useCallback(
    async (directionCode?: string) => {
      await analyzeResume(resumeId, directionCode);
      await queryClient.invalidateQueries({ queryKey: ['resumes', resumeId, 'analysis'] });
      await queryClient.invalidateQueries({ queryKey: ['resumes', resumeId] });
    },
    [resumeId, queryClient],
  );

  return {
    analysis: query.data ?? null,
    isLoading: query.isLoading,
    isAnalyzing: false,
    error: query.error,
    analyze,
    refetch: query.refetch,
  };
}
