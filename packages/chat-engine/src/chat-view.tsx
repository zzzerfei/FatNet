/* eslint-disable @typescript-eslint/no-explicit-any -- AI SDK UIMessage types require any casts for shape mismatch */
import { useState, useCallback, useRef, useEffect } from 'react';
import {
  ChatLayout,
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@fatnet/ui';
import { useBeautify } from './use-beautify';
import { useInputHistory } from './use-input-history';
import { useRoles } from './chat-hooks';
import { getErrorCodeMeta } from '@fatnet/shared-schemas';
import { useChatSession } from './hooks/use-chat-session';
import { useChatStream } from './hooks/use-chat-stream';
import { useStreamRetry } from './hooks/use-stream-retry';
import { useDisplayMessages } from './hooks/use-display-messages';
import { useChatAttachments } from './hooks/use-chat-attachments';
import { useChatVoice } from './hooks/use-chat-voice';
import { useChatActions } from './hooks/use-chat-actions';

export interface ChatViewProps {
  conversationId?: string;
  onSelectConversation?: (id: string) => void;
  onConversationCreated?: (id: string) => void;
  onConversationDeleted?: (id: string) => void;
  ttsEnabled?: boolean;
  /** 当前选中模型 ID（由全局模型状态提供） */
  selectedModelId?: string | null;
}

export function ChatView({
  conversationId,
  onSelectConversation,
  onConversationCreated,
  onConversationDeleted,
  ttsEnabled = true,
  selectedModelId: externalSelectedModelId,
}: ChatViewProps) {
  // ── 状态 ──
  const [input, setInput] = useState('');
  const [selectedPromptKey, setSelectedPromptKey] = useState<string | undefined>();
  /** 是否处于"待创建"的新对话状态（无 conversationId 时为 true） */
  const isPendingConversation = !conversationId;
  /** 删除确认弹框 */
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteResolve, setDeleteResolve] = useState<((v: boolean) => void) | null>(null);

  // ── 美化提示词 ──
  const { beautify, isLoading: isBeautifying } = useBeautify();

  // ── 输入历史（undo/redo） ──
  const { pushState, pushStateDebounced, clear: clearHistory } = useInputHistory('');

  // ── Hook: 会话管理 ──
  const {
    conversations,
    isCreatingConversation,
    handleNewChat,
    handleDeleteChat,
    handleTogglePin,
    handleRename,
  } = useChatSession({
    conversationId,
    onConversationDeleted,
    onNewChat: onConversationCreated ? () => onConversationCreated('') : undefined,
    confirmDelete: useCallback((id: string) => {
      setDeleteConfirmId(id);
      return new Promise<boolean>((resolve) => {
        setDeleteResolve(() => resolve);
      });
    }, []),
  });

  // ── Hook: 流式聊天 ──
  const {
    messages,
    setMessages,
    sendMessage,
    stop,
    regenerate,
    resumeStream,
    status,
    error: chatError,
    isStreaming,
    streamTimeout,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    modelsData,
  } = useChatStream({
    conversationId,
    modelConfigId: externalSelectedModelId,
    promptKey: selectedPromptKey,
  });

  // ── Hook: 流式断线重连 ──
  const { lastSendRef } = useStreamRetry({
    chatError,
    status,
    sendMessage,
    resumeStream,
  });

  // ── Hook: 消息格式转换 ──
  const displayMessages = useDisplayMessages({ messages });

  // ── 延迟创建会话：pending 状态下检测 assistant 消息中的 conversationId 并导航 ──
  const navigatedRef = useRef(false);
  useEffect(() => {
    if (isPendingConversation) {
      // 新建对话时重置导航标记
      navigatedRef.current = false;
    }
  }, [isPendingConversation]);
  useEffect(() => {
    if (!isPendingConversation || navigatedRef.current) return;
    // 从最新的 assistant 消息 metadata 中获取 conversationId
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    const newConvId = (lastAssistant as any)?.metadata?.conversationId as string | undefined;
    if (newConvId && onConversationCreated) {
      navigatedRef.current = true;
      onConversationCreated(newConvId);
    }
  }, [messages, isPendingConversation, onConversationCreated]);

  // ── 流式错误内联展示（提取错误码，使用友好消息） ──
  const inlineError = (() => {
    // 超时错误
    if (streamTimeout) {
      return {
        message: '模型响应超时，请检查模型配置或更换模型后重试',
        retryable: true,
      };
    }
    if (!chatError) return null;
    const rawMessage = chatError.message || '';

    // 尝试从 JSON 响应中提取错误码（后端返回 {"error":{"code":"xxx","message":"xxx"}}）
    let code = '';
    try {
      const parsed = JSON.parse(rawMessage);
      if (parsed?.error?.code) code = parsed.error.code;
      else if (parsed?.code) code = parsed.code;
    } catch {
      // 非 JSON，尝试 [CODE] 格式
      const errorCodeMatch = rawMessage.match(/\[([A-Z_]+)\]/);
      if (errorCodeMatch?.[1]) code = errorCodeMatch[1];
    }

    const meta = getErrorCodeMeta(code);
    return {
      message: code ? meta.userMessage : rawMessage,
      retryable: meta.retryable,
    };
  })();
  const {
    attachments,
    isUploading,
    blockModal,
    currentModelSupportsVision,
    handleAttach,
    handleRemoveAttachment,
    setBlockModal,
    clearAttachments,
  } = useChatAttachments({
    modelsData,
    selectedModelId: externalSelectedModelId ?? null,
  });

  // ── Hook: 语音 STT/TTS ──
  const inputRef = useRef(input);
  inputRef.current = input;

  const handleSTTResult = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      setInput((prev) => {
        const trimmed = prev.trimEnd();
        return trimmed ? `${trimmed} ${text}` : text;
      });
      pushState(inputRef.current);
    },
    [pushState],
  );

  const voice = useChatVoice({
    onSTTResult: handleSTTResult,
    ttsEnabled,
  });

  // ── Hook: 消息操作 ──
  const { handleCopy, handleEditSubmit, handleDeleteMessage, handleSearchMessages } =
    useChatActions({
      conversationId,
      setMessages: setMessages as any,
      sendMessage: sendMessage as any,
      selectedPromptKey,
      selectedModelId: externalSelectedModelId,
    });

  // ── 可选角色 ──
  const { data: roles } = useRoles();
  const roleOptions = roles ?? [];

  // ── 美化 ──
  const handleBeautify = useCallback(async () => {
    if (!input.trim() || isBeautifying) return;
    try {
      const beautified = await beautify({ text: input, conversationId });
      setInput(beautified);
      pushState(beautified);
    } catch {
      // beautify 内部已 toast
    }
  }, [input, conversationId, isBeautifying, beautify, pushState]);

  const handleInputChange = useCallback(
    (value: string) => {
      setInput(value);
      pushStateDebounced(value);
    },
    [pushStateDebounced],
  );

  // ── 发送 ──
  const handleSend = useCallback(() => {
    const content = input.trim();
    if (!content && attachments.length === 0) return;

    // 非 Vision 模型 + 图片附件 → 拦截
    const imageAttachments = attachments.filter((a) => a.fileType.startsWith('image/'));
    if (!currentModelSupportsVision && imageAttachments.length > 0) {
      const modelName = (() => {
        const allModels = [...(modelsData?.system ?? []), ...(modelsData?.personal ?? [])];
        return allModels.find((m) => m.id === externalSelectedModelId)?.modelName ?? '当前模型';
      })();
      setBlockModal({
        show: true,
        modelName,
        imageAttachments,
        content,
      });
      return;
    }

    setInput('');
    clearHistory();

    const currentAttachments = [...attachments];
    clearAttachments();

    const fileParts = currentAttachments.map((a) => ({
      type: 'file' as const,
      mediaType: a.fileType,
      filename: a.fileName,
      url: a.url,
    }));

    const sendBody: Record<string, unknown> = {
      promptKey: selectedPromptKey ?? undefined,
      modelConfigId: externalSelectedModelId ?? undefined,
      ...(currentAttachments.length > 0 ? { attachments: currentAttachments } : {}),
    };

    lastSendRef.current = { text: content || '(附件)', files: fileParts, body: sendBody };

    sendMessage(
      {
        text: content || '(附件)',
        files: fileParts.length > 0 ? fileParts : undefined,
      } as any,
      { body: sendBody } as any,
    );
  }, [
    input,
    attachments,
    sendMessage,
    currentModelSupportsVision,
    modelsData,
    externalSelectedModelId,
    selectedPromptKey,
    clearAttachments,
    clearHistory,
    lastSendRef,
    setBlockModal,
  ]);

  return (
    <>
      <ChatLayout
        conversations={conversations}
        activeConversationId={conversationId}
        isCreatingConversation={isCreatingConversation}
        onSelectConversation={(id) => onSelectConversation?.(id)}
        onNewConversation={handleNewChat}
        onDeleteConversation={handleDeleteChat}
        onTogglePin={handleTogglePin}
        onRenameConversation={handleRename}
        messages={displayMessages}
        streamError={inlineError}
        onCopy={handleCopy}
        inputValue={input}
        onInputChange={handleInputChange}
        onSubmit={handleSend}
        onStop={isStreaming ? stop : undefined}
        onRetry={regenerate}
        onEditSubmit={handleEditSubmit}
        onRegenerate={regenerate}
        onDelete={handleDeleteMessage}
        onLoadMore={fetchNextPage}
        hasMore={hasNextPage}
        isLoadingMore={isFetchingNextPage}
        status={isStreaming ? 'streaming' : 'ready'}
        supportsVision={currentModelSupportsVision}
        attachments={attachments}
        onAttach={handleAttach}
        onRemoveAttachment={handleRemoveAttachment}
        isUploading={isUploading}
        roleOptions={roleOptions}
        selectedPromptKey={selectedPromptKey}
        onSelectPromptKey={setSelectedPromptKey}
        onBeautify={handleBeautify}
        isBeautifying={isBeautifying}
        beautifyEnabled={true}
        isRecording={voice.isRecording}
        recordingDuration={voice.recordingDuration}
        audioLevel={voice.audioLevel}
        isSTTProcessing={voice.isSTTProcessing}
        onMicStart={voice.onMicStart}
        onMicStop={voice.onMicStop}
        onMicCancel={voice.onMicCancel}
        onTTSPlay={voice.onTTSPlay}
        ttsActiveMessageId={voice.ttsActiveMessageId}
        ttsAudioState={voice.ttsAudioState}
        onTTSPause={voice.onTTSPause}
        onTTSResume={voice.onTTSResume}
        onTTSStop={voice.onTTSStop}
        onSearchMessages={handleSearchMessages}
      />

      {/* Non-Vision image block modal */}
      {blockModal?.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card border rounded-2xl shadow-xl max-w-sm w-full mx-4 p-6 space-y-4">
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-foreground">
                {blockModal.modelName} 不支持图片识别
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                图片请使用 Vision 模型发送（如 GPT-4o、Claude 等）。
                {blockModal.imageAttachments.length > 1
                  ? `当前 ${blockModal.imageAttachments.length} 个图片附件无法发送。`
                  : ''}
              </p>
            </div>
            <div className="flex items-center gap-3 justify-end">
              <button
                onClick={() => setBlockModal(null)}
                className="px-4 py-2 text-sm rounded-xl border border-border
                           text-muted-foreground hover:text-foreground hover:bg-accent
                           transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => {
                  // 移除图片附件，保留非图片附件，发送纯文本
                  const nonImageAttachments = attachments.filter(
                    (a) => !a.fileType.startsWith('image/'),
                  );
                  setBlockModal(null);
                  setInput('');
                  clearHistory();
                  clearAttachments();

                  const fileParts = nonImageAttachments.map((a) => ({
                    type: 'file' as const,
                    mediaType: a.fileType,
                    filename: a.fileName,
                    url: a.url,
                  }));

                  const sendBody: Record<string, unknown> = {
                    promptKey: selectedPromptKey ?? undefined,
                    modelConfigId: externalSelectedModelId ?? undefined,
                    ...(nonImageAttachments.length > 0 ? { attachments: nonImageAttachments } : {}),
                  };

                  lastSendRef.current = {
                    text: blockModal.content,
                    files: fileParts,
                    body: sendBody,
                  };

                  sendMessage(
                    {
                      text: blockModal.content,
                      files: fileParts.length > 0 ? fileParts : undefined,
                    } as any,
                    { body: sendBody } as any,
                  );
                }}
                className="px-4 py-2 text-sm rounded-xl bg-primary text-primary-foreground
                           hover:bg-primary/90 transition-colors"
              >
                仅发送文本
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 删除对话确认弹框 */}
      <AlertDialog
        open={deleteConfirmId !== null}
        onOpenChange={(open) => {
          if (!open) {
            deleteResolve?.(false);
            setDeleteConfirmId(null);
            setDeleteResolve(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除对话</AlertDialogTitle>
            <AlertDialogDescription>确定要删除这个对话吗？此操作不可撤销。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                deleteResolve?.(false);
                setDeleteConfirmId(null);
                setDeleteResolve(null);
              }}
            >
              取消
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                deleteResolve?.(true);
                setDeleteConfirmId(null);
                setDeleteResolve(null);
              }}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
