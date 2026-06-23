import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listTemplatesAdmin, toggleTemplate, deleteTemplate } from '../api/resumeTemplateApi';

export function useResumeTemplatesAdmin() {
  return useQuery({
    queryKey: ['resumeTemplatesAdmin'],
    queryFn: listTemplatesAdmin,
  });
}

export function useToggleTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: toggleTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resumeTemplatesAdmin'] }),
  });
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resumeTemplatesAdmin'] }),
  });
}
