import { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { applySuggestion } from '../api/resumeApi';
import type { ApplySuggestionDto } from '../api/types';

export function useApplySuggestion(resumeId: string) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const apply = useCallback(
    async (section: string, index: number, content: Record<string, unknown>) => {
      setLoading(true);
      setError(null);
      try {
        const dto: ApplySuggestionDto = { section, index, content };
        const result = await applySuggestion(resumeId, dto);
        await queryClient.invalidateQueries({ queryKey: ['resumes', resumeId] });
        await queryClient.invalidateQueries({ queryKey: ['resumes', resumeId, 'analysis'] });
        return result;
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [resumeId, queryClient],
  );

  return { apply, loading, error };
}
