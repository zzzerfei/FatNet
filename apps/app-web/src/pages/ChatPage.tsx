import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@fatnet/auth';
import { ChatView } from '@fatnet/chat-engine';
import { useFeatureFlags } from '@/features/config/hooks/useFeatureFlags';
import { useGlobalModel } from '@/contexts/GlobalModelContext';
import { useCallback } from 'react';

export function ChatPage() {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { data: flags } = useFeatureFlags();
  const { selectedModelId } = useGlobalModel();

  const handleConversationCreated = useCallback(
    (id: string) => {
      if (id) {
        navigate(`/chat/${id}`, { replace: true });
      } else {
        navigate('/chat', { replace: true });
      }
    },
    [navigate],
  );

  if (!isLoggedIn) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4 p-8 rounded-2xl bg-surface-glass">
          <div className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center bg-glow-blue">
            <svg
              className="w-7 h-7 text-accent-blue"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
              />
            </svg>
          </div>
          <p className="text-lg font-heading font-semibold text-foreground">请先登录</p>
          <p className="text-secondary">登录后即可使用 AI 聊天功能</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full">
      <ChatView
        conversationId={conversationId}
        onSelectConversation={(id) => navigate(`/chat/${id}`)}
        onConversationCreated={handleConversationCreated}
        onConversationDeleted={() => {
          navigate('/chat', { replace: true });
        }}
        ttsEnabled={flags?.tts ?? true}
        selectedModelId={selectedModelId}
      />
    </div>
  );
}
