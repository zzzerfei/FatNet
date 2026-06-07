import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchChatConfig, updateChatConfig, fetchChatRoles } from '../api/chatConfigApi';
import type { UpdateChatConfigInput } from '../api/types';

export function useChatConfig() {
  return useQuery({
    queryKey: ['admin', 'chat-config'],
    queryFn: fetchChatConfig,
  });
}

export function useUpdateChatConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateChatConfigInput) => updateChatConfig(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat-config'] });
      toast.success('聊天配置已保存');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : '保存失败');
    },
  });
}

export function useChatRoles() {
  return useQuery({
    queryKey: ['admin', 'chat-config', 'roles'],
    queryFn: fetchChatRoles,
  });
}
