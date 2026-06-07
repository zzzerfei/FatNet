import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  fetchChatRoles,
  createChatRole,
  updateChatRole,
  deleteChatRole,
} from '../api/chatRolesApi';
import type { CreateChatRoleInput, UpdateChatRoleInput } from '../api/types';

export function useChatRolesList() {
  return useQuery({
    queryKey: ['admin', 'chat-roles'],
    queryFn: fetchChatRoles,
  });
}

export function useCreateChatRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateChatRoleInput) => createChatRole(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat-roles'] });
      toast.success('角色已创建');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : '创建失败');
    },
  });
}

export function useUpdateChatRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...input }: { id: string } & UpdateChatRoleInput) =>
      updateChatRole(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat-roles'] });
      toast.success('角色已更新');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : '更新失败');
    },
  });
}

export function useDeleteChatRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteChatRole(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat-roles'] });
      toast.success('角色已删除');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : '删除失败');
    },
  });
}
