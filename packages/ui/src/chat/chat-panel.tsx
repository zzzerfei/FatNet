import { useState, useCallback, useMemo } from 'react';
import { X } from 'lucide-react';
import { cn } from '../lib/utils';
import { Button } from '../components/button';
import { MessageList } from './message-list';
import { MessageItem } from './message-item';
import { ChatInput } from './chat-input';
import { ArticlePanel } from './article-panel';
import { ImageLightbox } from './image-lightbox';
import type { MessageListProps } from './message-list';
import type { ChatInputProps } from './chat-input';
import type { MessageData } from './message-item';

export interface RoleOption {
  id: string;
  key: string;
  name: string;
  description?: string | null;
}

export interface ChatPanelProps {
  messages: MessageListProps['messages'];
  isLoading?: boolean;
  error?: { message: string } | null;
  /** 流式错误（展示在 AI 气泡内） */
  streamError?: { message: string; retryable?: boolean } | null;
  onRetry?: () => void;
  onCopy?: (content: string, id: string) => void;
  onEditSubmit?: (id: string, content: string) => void | Promise<void>;
  onRegenerate?: () => void;
  onDelete?: (id: string) => void;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  hasMore?: boolean;
  renderMessage?: MessageListProps['renderMessage'];
  inputValue: string;
  onInputChange: (value: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  status?: ChatInputProps['status'];
  placeholder?: string;
  modelSelector?: React.ReactNode;
  /** 附件列表 */
  attachments?: ChatInputProps['attachments'];
  /** 添加附件回调 */
  onAttach?: ChatInputProps['onAttach'];
  /** 移除附件回调 */
  onRemoveAttachment?: ChatInputProps['onRemoveAttachment'];
  /** 上传中 */
  isUploading?: boolean;
  /** 当前模型是否支持 Vision */
  supportsVision?: boolean;
  /** 可选角色列表 */
  roleOptions?: RoleOption[];
  /** 当前选中的角色 key */
  selectedPromptKey?: string;
  /** 选择角色 */
  onSelectPromptKey?: (key: string | undefined) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  className?: string;
  // ── 美化提示词 ──
  onBeautify?: () => void;
  isBeautifying?: boolean;
  beautifyEnabled?: boolean;
  // ── 语音输入 ──
  isRecording?: boolean;
  recordingDuration?: number;
  audioLevel?: number;
  isSTTProcessing?: boolean;
  onMicStart?: () => void;
  onMicStop?: () => void;
  onMicCancel?: () => void;
  // ── TTS 播放 ──
  onTTSPlay?: (messageId: string, text: string) => void;
  ttsActiveMessageId?: string | null;
  ttsAudioState?: 'idle' | 'loading' | 'ready' | 'playing' | 'paused';
  onTTSPause?: () => void;
  onTTSResume?: () => void;
  onTTSStop?: () => void;
  /** 长文阅读回调（不传则使用内置面板） */
  onArticleView?: (content: string) => void;
}

export function ChatPanel({
  messages,
  isLoading,
  error,
  streamError,
  onRetry,
  onCopy,
  onEditSubmit,
  onRegenerate,
  onDelete,
  onLoadMore,
  isLoadingMore,
  hasMore,
  renderMessage: externalRenderMessage,
  inputValue,
  onInputChange,
  onSubmit,
  onStop,
  status,
  placeholder = '输入消息，Enter 发送，Shift+Enter 换行',
  modelSelector,
  attachments,
  onAttach,
  onRemoveAttachment,
  isUploading,
  supportsVision,
  roleOptions,
  selectedPromptKey,
  onSelectPromptKey,
  onKeyDown,
  className,
  onBeautify,
  isBeautifying,
  beautifyEnabled,
  isRecording,
  recordingDuration,
  audioLevel,
  isSTTProcessing,
  onMicStart,
  onMicStop,
  onMicCancel,
  onTTSPlay,
  ttsActiveMessageId,
  ttsAudioState,
  onTTSPause,
  onTTSResume,
  onTTSStop,
  onArticleView: externalArticleView,
}: ChatPanelProps) {
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [articleContent, setArticleContent] = useState<string | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    images: string[];
    index: number;
  } | null>(null);

  const handleEditStart = useCallback((id: string, content: string) => {
    setEditingMessageId(id);
    setEditingContent(content);
  }, []);

  const handleEditCancel = useCallback(() => {
    setEditingMessageId(null);
    setEditingContent('');
  }, []);

  const handleArticleView = useCallback(
    (content: string) => {
      if (externalArticleView) {
        externalArticleView(content);
      } else {
        setArticleContent(content);
      }
    },
    [externalArticleView],
  );

  const handleImageClick = useCallback(
    (messageId: string, imageIndex: number) => {
      const msg = messages.find((m) => m.id === messageId);
      if (!msg?.attachments) return;
      const imageUrls = msg.attachments
        .filter((a) => a.fileType.startsWith('image/'))
        .map((a) => a.url);
      if (imageUrls.length === 0) return;
      // 计算点击的图片在图片列表中的实际索引
      const clickedAtt = msg.attachments[imageIndex];
      const imageIdx = clickedAtt?.fileType.startsWith('image/')
        ? imageUrls.indexOf(clickedAtt.url)
        : 0;
      setLightboxState({ images: imageUrls, index: Math.max(0, imageIdx) });
    },
    [messages],
  );

  const handleEditSubmit = useCallback(async () => {
    if (!editingMessageId || !editingContent.trim()) return;
    await onEditSubmit?.(editingMessageId, editingContent.trim());
    setEditingMessageId(null);
    setEditingContent('');
  }, [editingMessageId, editingContent, onEditSubmit]);

  const isStreaming = status === 'streaming' || status === 'submitted';

  // ── 计算当前流式输出的消息 ID ──
  // 流式中或流式错误时，最后一条 assistant 消息就是目标消息
  const streamingMessageId = useMemo(() => {
    if (!isStreaming && !streamError) return null;
    // 从后往前找最后一条 assistant 消息
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') return messages[i].id;
    }
    return null;
  }, [isStreaming, streamError, messages]);

  const combinedSelector = modelSelector;

  const editRenderMessage = useCallback(
    (msg: MessageData) => {
      if (editingMessageId === msg.id) {
        return (
          <div className="flex justify-end px-4">
            <div className="max-w-[85%] w-full space-y-2">
              <div
                className="rounded-2xl p-0.5"
                style={{
                  background:
                    'linear-gradient(135deg, oklch(0.58 0.22 265), oklch(0.606 0.219 293))',
                }}
              >
                <div className="rounded-[14px] p-2" style={{ background: 'oklch(1 0 0)' }}>
                  <ChatInput
                    value={editingContent}
                    onChange={setEditingContent}
                    onSubmit={handleEditSubmit}
                    onStop={onStop}
                    status={isStreaming ? 'streaming' : 'ready'}
                    modelSelector={combinedSelector}
                    placeholder="编辑消息..."
                    className="border-0 bg-transparent"
                    roleOptions={roleOptions}
                    selectedPromptKey={selectedPromptKey}
                    onSelectPromptKey={onSelectPromptKey}
                    isRecording={isRecording}
                    recordingDuration={recordingDuration}
                    audioLevel={audioLevel}
                    isSTTProcessing={isSTTProcessing}
                    onMicStart={onMicStart}
                    onMicStop={onMicStop}
                    onMicCancel={onMicCancel}
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 text-xs text-muted-foreground">
                <span>编辑模式</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto py-0.5 px-2 text-xs text-muted-foreground hover:text-foreground"
                  onClick={handleEditCancel}
                >
                  <X className="h-3 w-3 mr-1" />
                  取消
                </Button>
              </div>
            </div>
          </div>
        );
      }
      return (
        <MessageItem
          message={msg}
          streamingMessageId={streamingMessageId}
          onCopy={onCopy}
          onEdit={handleEditStart}
          onRegenerate={onRegenerate}
          onDelete={onDelete}
          onTTSPlay={onTTSPlay}
          ttsActiveMessageId={ttsActiveMessageId}
          ttsAudioState={ttsAudioState}
          onTTSPause={onTTSPause}
          onTTSResume={onTTSResume}
          onTTSStop={onTTSStop}
          onArticleView={handleArticleView}
          onImageClick={handleImageClick}
          error={msg.id === streamingMessageId && streamError ? streamError : undefined}
        />
      );
    },
    [
      editingMessageId,
      editingContent,
      handleEditSubmit,
      handleEditCancel,
      handleEditStart,
      onStop,
      onRegenerate,
      isStreaming,
      onCopy,
      combinedSelector,
      streamingMessageId,
      onTTSPlay,
      ttsActiveMessageId,
      ttsAudioState,
      onTTSPause,
      onTTSResume,
      onTTSStop,
      handleArticleView,
      handleImageClick,
      streamError,
    ],
  );

  const combinedRenderMessage = useCallback(
    (msg: MessageData) => {
      if (editingMessageId === msg.id) return editRenderMessage(msg);
      return externalRenderMessage ? externalRenderMessage(msg) : editRenderMessage(msg);
    },
    [editingMessageId, externalRenderMessage, editRenderMessage],
  );

  return (
    <div className={cn('flex-1 flex min-h-0', className)}>
      <div className="flex-1 flex flex-col min-h-0">
        <MessageList
          messages={messages}
          streamingMessageId={streamingMessageId}
          isLoading={isLoading}
          error={error}
          streamError={streamError}
          onRetry={onRetry}
          onCopy={onCopy}
          onEdit={handleEditStart}
          onRegenerate={onRegenerate}
          onDelete={onDelete}
          onLoadMore={onLoadMore}
          isLoadingMore={isLoadingMore}
          hasMore={hasMore}
          renderMessage={combinedRenderMessage}
        />

        <ChatInput
          value={inputValue}
          onChange={onInputChange}
          onSubmit={onSubmit}
          onStop={onStop}
          status={status}
          placeholder={placeholder}
          modelSelector={combinedSelector}
          attachments={attachments}
          onAttach={onAttach}
          onRemoveAttachment={onRemoveAttachment}
          isUploading={isUploading}
          supportsVision={supportsVision}
          onKeyDown={onKeyDown}
          onBeautify={onBeautify}
          isBeautifying={isBeautifying}
          beautifyEnabled={beautifyEnabled}
          isRecording={isRecording}
          recordingDuration={recordingDuration}
          audioLevel={audioLevel}
          isSTTProcessing={isSTTProcessing}
          onMicStart={onMicStart}
          onMicStop={onMicStop}
          onMicCancel={onMicCancel}
          roleOptions={roleOptions}
          selectedPromptKey={selectedPromptKey}
          onSelectPromptKey={onSelectPromptKey}
        />
      </div>

      {/* Article Panel */}
      {articleContent && !externalArticleView && (
        <ArticlePanel content={articleContent} onClose={() => setArticleContent(null)} />
      )}

      {/* Image Lightbox */}
      {lightboxState && (
        <ImageLightbox
          images={lightboxState.images}
          initialIndex={lightboxState.index}
          onClose={() => setLightboxState(null)}
        />
      )}
    </div>
  );
}
