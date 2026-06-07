import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchApps,
  createApp,
  updateApp,
  deleteApp,
  fetchAppPrompts,
  createAppPrompt,
  updateAppPrompt,
  deleteAppPrompt,
} from '../api/appsApi';

export function useAppList() {
  return useQuery({
    queryKey: ['admin', 'apps'],
    queryFn: fetchApps,
  });
}

export function useCreateApp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createApp,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'apps'] });
    },
  });
}

export function useUpdateApp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string; name?: string; route?: string; description?: string; isActive?: boolean }) =>
      updateApp(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'apps'] });
    },
  });
}

export function useDeleteApp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteApp,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'apps'] });
    },
  });
}

export function useAppPrompts(appId: string) {
  return useQuery({
    queryKey: ['admin', 'apps', appId, 'prompts'],
    queryFn: () => fetchAppPrompts(appId),
    enabled: !!appId,
  });
}

export function useCreateAppPrompt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ appId, ...input }: { appId: string; role: string; name: string; content: string }) =>
      createAppPrompt(appId, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'apps', variables.appId, 'prompts'] });
    },
  });
}

export function useUpdateAppPrompt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      appId,
      promptId,
      ...input
    }: {
      appId: string;
      promptId: string;
      role?: string;
      name?: string;
      content?: string;
    }) => updateAppPrompt(appId, promptId, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'apps', variables.appId, 'prompts'] });
    },
  });
}

export function useDeleteAppPrompt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ appId, promptId }: { appId: string; promptId: string }) =>
      deleteAppPrompt(appId, promptId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'apps', variables.appId, 'prompts'] });
    },
  });
}