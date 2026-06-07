import { useMemo } from 'react';
import { useQuery, useMutation, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Conversation,
  ConversationListResponse,
  Message,
  AvailableModels,
} from '@fatnet/shared-schemas';
import {
  fetchConversations,
  fetchConversation,
  fetchMessages,
  fetchAvailableModels,
  fetchRoles,
  createConversation,
  deleteConversation,
  searchMessages,
  fetchUserModelConfigs,
  createUserModelConfig,
  updateUserModelConfig,
  deleteUserModelConfig,
  setDefaultUserModelConfig,
} from './api/chat.api';
import type {
  RoleOption,
  SearchResult,
  CreateUserModelConfigInput,
  UpdateUserModelConfigInput,
} from './api/chat.api';

export function useConversations(page = 1, pageSize = 50) {
  return useQuery<ConversationListResponse>({
    queryKey: ['conversations', page, pageSize],
    queryFn: () => fetchConversations(page, pageSize),
    staleTime: 2 * 60_000, // 2 分钟内不重复请求
  });
}

export function useConversation(id: string | null) {
  return useQuery<Conversation>({
    queryKey: ['conversation', id],
    queryFn: () => {
      if (!id) throw new Error('Conversation ID is required');
      return fetchConversation(id);
    },
    enabled: !!id,
  });
}

export function useMessages(conversationId: string | undefined) {
  return useInfiniteQuery({
    queryKey: ['messages', conversationId],
    queryFn: async ({ pageParam }) => {
      if (!conversationId) {
        return { items: [], cursor: null, hasMore: false };
      }
      return fetchMessages(conversationId, pageParam as string | undefined);
    },
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.cursor : undefined),
    initialPageParam: undefined as string | undefined,
    enabled: Boolean(conversationId),
  });
}

/** 历史消息扁平化：返回按时间升序（最旧在前）的 Message[] */
export function useMessagesFlat(conversationId: string | undefined) {
  const query = useMessages(conversationId);
  const flatMessages = useMemo<Message[]>(() => {
    if (!query.data) return [];
    // 每条 page.items 是升序（旧→新），flat 后整体是 [旧→新, 旧→新]
    // 用户需要旧→新显示，所以直接 flatMap 即可
    const all: Message[] = [];
    for (const page of query.data.pages) {
      all.push(...page.items);
    }
    return all;
  }, [query.data]);
  return { ...query, data: flatMessages };
}

export function useCreateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { title?: string; modelConfigId?: string }) =>
      createConversation(params.title, params.modelConfigId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteConversation(id),
    onMutate: async (_id) => {
      await queryClient.cancelQueries({ queryKey: ['conversations'] });
      const previous = queryClient.getQueryData(['conversations']);
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['conversations'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useAvailableModels(enabled?: boolean) {
  return useQuery<AvailableModels>({
    queryKey: ['availableModels'],
    queryFn: fetchAvailableModels,
    enabled,
    staleTime: 5 * 60_000, // 5 分钟内不重复请求
  });
}

export function useRoles(appId?: string) {
  return useQuery<RoleOption[]>({
    queryKey: ['promptRoles', appId],
    queryFn: () => fetchRoles(appId),
    staleTime: 60_000,
  });
}

export function useSearchMessages(query: string, page = 1, pageSize = 20) {
  return useQuery<SearchResult>({
    queryKey: ['searchMessages', query, page, pageSize],
    queryFn: () => searchMessages(query, page, pageSize),
    enabled: query.trim().length > 0,
    staleTime: 30_000,
  });
}

export function useUserModelConfigs() {
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: ['user', 'model-configs'],
    queryFn: fetchUserModelConfigs,
    staleTime: 2 * 60_000,
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateUserModelConfigInput) => createUserModelConfig(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'model-configs'] });
      queryClient.invalidateQueries({ queryKey: ['availableModels'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateUserModelConfigInput }) =>
      updateUserModelConfig(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'model-configs'] });
      queryClient.invalidateQueries({ queryKey: ['availableModels'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteUserModelConfig(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'model-configs'] });
      queryClient.invalidateQueries({ queryKey: ['availableModels'] });
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) => setDefaultUserModelConfig(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'model-configs'] });
      queryClient.invalidateQueries({ queryKey: ['availableModels'] });
    },
  });

  return {
    configs: listQuery.data?.items ?? [],
    isLoading: listQuery.isLoading,
    createConfig: createMutation.mutate,
    updateConfig: updateMutation.mutate,
    deleteConfig: deleteMutation.mutate,
    setDefaultConfig: setDefaultMutation.mutate,
  };
}
