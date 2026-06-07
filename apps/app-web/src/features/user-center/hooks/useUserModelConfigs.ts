import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchModelConfigs,
  createModelConfig,
  updateModelConfig,
  deleteModelConfig,
  setDefaultModelConfig,
} from '../api/userCenterApi';
import type {
  CreateUserModelConfigInput,
  UpdateUserModelConfigInput,
  UserModelConfig,
} from '../api/types';

export function useUserModelConfigs() {
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: ['user', 'model-configs'],
    queryFn: fetchModelConfigs,
    staleTime: 2 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateUserModelConfigInput) => createModelConfig(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'model-configs'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateUserModelConfigInput }) =>
      updateModelConfig(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'model-configs'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteModelConfig(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['user', 'model-configs'] });
      const previous = queryClient.getQueryData<{ items: UserModelConfig[]; total: number }>([
        'user',
        'model-configs',
      ]);
      if (previous) {
        queryClient.setQueryData(['user', 'model-configs'], {
          items: previous.items.filter((item) => item.id !== id),
          total: previous.total - 1,
        });
      }
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['user', 'model-configs'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'model-configs'] });
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) => setDefaultModelConfig(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'model-configs'] });
    },
  });

  return {
    configs: listQuery.data?.items ?? [],
    total: listQuery.data?.total ?? 0,
    isLoading: listQuery.isLoading,
    error: listQuery.error,
    createConfig: createMutation.mutate,
    isCreating: createMutation.isPending,
    updateConfig: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    deleteConfig: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
    setDefaultConfig: setDefaultMutation.mutate,
  };
}
