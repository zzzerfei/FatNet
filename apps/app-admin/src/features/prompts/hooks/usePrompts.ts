import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  PromptListResponse,
  PromptTemplate,
  CreatePromptInput,
  UpdatePromptInput,
} from '@fatnet/shared-schemas';
import {
  fetchPromptList,
  fetchPromptById,
  createPrompt,
  updatePrompt,
  deletePrompt,
} from '../api/promptApi';

export function usePromptList(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
}) {
  return useQuery<PromptListResponse>({
    queryKey: ['prompts', params],
    queryFn: () => fetchPromptList(params),
    placeholderData: (prev) => prev,
  });
}

export function usePromptDetail(id: string | null) {
  return useQuery<PromptTemplate>({
    queryKey: ['prompts', id],
    queryFn: () => {
      if (!id) throw new Error('Missing prompt id');
      return fetchPromptById(id);
    },
    enabled: !!id,
  });
}

export function useCreatePrompt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePromptInput) => createPrompt(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
    },
  });
}

export function useUpdatePrompt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePromptInput }) =>
      updatePrompt(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
    },
  });
}

export function useDeletePrompt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePrompt(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
    },
  });
}
