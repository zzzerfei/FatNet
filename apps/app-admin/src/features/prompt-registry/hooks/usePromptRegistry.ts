import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  PromptRegistryItem,
  PromptRegistryListResponse,
  PromptRegistryVersionItem,
} from '../api/types';
import type {
  CreatePromptRegistryInput,
  UpdatePromptRegistryInput,
} from '@fatnet/shared-schemas';
import {
  fetchPromptRegistryList,
  fetchPromptRegistryById,
  createPromptRegistry,
  updatePromptRegistry,
  deletePromptRegistry,
  fetchPromptRegistryVersions,
  rollbackPromptRegistry,
} from '../api/promptRegistryApi';

export function usePromptRegistryList(params: {
  page?: number;
  pageSize?: number;
  type?: string;
  search?: string;
}) {
  return useQuery<PromptRegistryListResponse>({
    queryKey: ['promptRegistry', params],
    queryFn: () => fetchPromptRegistryList(params),
    placeholderData: (prev) => prev,
  });
}

export function usePromptRegistryDetail(id: string | null) {
  return useQuery<PromptRegistryItem>({
    queryKey: ['promptRegistry', 'detail', id],
    queryFn: () => fetchPromptRegistryById(id!),
    enabled: !!id,
  });
}

export function usePromptRegistryVersions(id: string | null) {
  return useQuery<PromptRegistryVersionItem[]>({
    queryKey: ['promptRegistry', 'versions', id],
    queryFn: () => fetchPromptRegistryVersions(id!),
    enabled: !!id,
  });
}

export function useCreatePromptRegistry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePromptRegistryInput) => createPromptRegistry(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promptRegistry'] });
    },
  });
}

export function useUpdatePromptRegistry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePromptRegistryInput }) =>
      updatePromptRegistry(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promptRegistry'] });
    },
  });
}

export function useDeletePromptRegistry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePromptRegistry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promptRegistry'] });
    },
  });
}

export function useRollbackPromptRegistry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, versionId }: { id: string; versionId: string }) =>
      rollbackPromptRegistry(id, versionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promptRegistry'] });
    },
  });
}
