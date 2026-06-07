import { apiClient } from '@fatnet/http-client';
import type {
  Conversation,
  ConversationListResponse,
  Message,
  StreamChatInput,
  AvailableModels,
  EditMessageInput,
  UpdateConversationTitleInput,
} from '@fatnet/shared-schemas';
import { CHAT } from './endpoints';

export async function fetchConversations(
  page: number,
  pageSize: number,
): Promise<ConversationListResponse> {
  const { data } = await apiClient.get<{ success: boolean; data: ConversationListResponse }>(
    CHAT.conversations,
    { params: { page, pageSize } },
  );
  return data.data;
}

export async function fetchConversation(id: string): Promise<Conversation> {
  const { data } = await apiClient.get<{ success: boolean; data: Conversation }>(
    CHAT.conversation(id),
  );
  return data.data;
}

export async function createConversation(
  title?: string,
  modelConfigId?: string,
): Promise<Conversation> {
  const { data } = await apiClient.post<{ success: boolean; data: Conversation }>(
    CHAT.conversations,
    { title, modelConfigId },
  );
  return data.data;
}

export async function deleteConversation(id: string): Promise<void> {
  await apiClient.delete(CHAT.conversation(id));
}

export async function fetchMessages(
  conversationId: string,
  cursor?: string,
): Promise<{ items: Message[]; cursor: string | null; hasMore: boolean }> {
  const { data } = await apiClient.get<{
    success: boolean;
    data: { items: Message[]; cursor: string | null; hasMore: boolean };
  }>(CHAT.messages(conversationId), { params: { cursor } });
  return data.data;
}

export async function fetchAvailableModels(): Promise<AvailableModels> {
  const { data } = await apiClient.get<{ success: boolean; data: AvailableModels }>(
    CHAT.availableModels,
  );
  return data.data;
}

export async function editMessage(
  messageId: string,
  input: EditMessageInput,
): Promise<{
  message: Message;
  remainingHistory: Message[];
}> {
  const { data } = await apiClient.patch<{
    success: boolean;
    data: { message: Message; remainingHistory: Message[] };
  }>(CHAT.message(messageId), input);
  return data.data;
}

export async function updateConversationTitle(
  id: string,
  input: UpdateConversationTitleInput,
): Promise<{ id: string; title: string }> {
  const { data } = await apiClient.patch<{
    success: boolean;
    data: { id: string; title: string };
  }>(CHAT.conversation(id), input);
  return data.data;
}

export async function streamChat(
  input: StreamChatInput,
  signal?: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  // eslint-disable-next-line no-restricted-globals -- native fetch required for ReadableStream (axios not supported)
  const response = await fetch(`/api${CHAT.stream}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    credentials: 'include',
    signal,
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`Chat stream failed: ${response.status}${errorBody ? ` - ${errorBody}` : ''}`);
  }

  if (!response.body) {
    throw new Error('No response body');
  }

  return response.body;
}
