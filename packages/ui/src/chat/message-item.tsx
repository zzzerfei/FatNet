import { useState, memo, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Copy,
  Check,
  Pencil,
  RefreshCw,
  Bot,
  User,
  FileText,
  Volume2,
  Pause,
  Play,
  Square,
  Loader2,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../components/tooltip';
import { StreamingContent } from './streaming-content';
import { ThinkingBlock } from './thinking-block';
import { InlineImageCard } from './inline-image-card';
import { formatTimestamp } from './timestamp-utils';
import { PROSE_CLASSES, getMarkdownComponents, REMARK_PLUGINS } from './markdown-shared';

export interface AttachmentInfo {
  url: string;
  fileName: string;
  fileType: string;
  fileSize: number;
}

export interface MessageData {
  id: string;
  role: string;
  content: string;
  createdAt?: Date;
  attachments?: AttachmentInfo[];
  /** 思考链内容（DeepSeek 等模型的推理过程） */
  reasoningContent?: string;
  /** 使用的模型名称 */
  modelName?: string;
  /** Token 消耗统计 */
  usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number };
  /** 用户头像 URL */
  userAvatarUrl?: string;
}

export interface MessageItemProps {
  message: MessageData;
  streamingMessageId?: string | null;
  isFirstInDay?: boolean;
  onCopy?: (content: string, id: string) => void;
  onEdit?: (id: string, content: string) => void;
  onRegenerate?: () => void;
  onDelete?: (id: string) => void;
  className?: string;
  onTTSPlay?: (messageId: string, text: string) => void;
  ttsActiveMessageId?: string | null;
  ttsAudioState?: 'idle' | 'loading' | 'ready' | 'playing' | 'paused';
  onTTSPause?: () => void;
  onTTSResume?: () => void;
  onTTSStop?: () => void;
  /** 长文阅读回调 */
  onArticleView?: (content: string) => void;
  /** 点击图片附件回调，参数为 (messageId, imageIndex) */
  onImageClick?: (messageId: string, imageIndex: number) => void;
  /** 流式错误信息（仅 assistant 消息） */
  error?: { message: string; retryable?: boolean } | null;
}

const MessageItemBase = ({
  message,
  streamingMessageId,
  isFirstInDay = false,
  onCopy,
  onEdit,
  onRegenerate,
  onDelete,
  className,
  onTTSPlay,
  ttsActiveMessageId,
  ttsAudioState,
  onTTSPause,
  onTTSResume,
  onTTSStop,
  onArticleView,
  onImageClick,
  error,
}: MessageItemProps) => {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCopy = async () => {
    if (onCopy) {
      onCopy(message.content, message.id);
    } else {
      try {
        await navigator.clipboard.writeText(message.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore
      }
    }
  };

  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';
  const isStreaming = message.id === streamingMessageId;

  // 折叠检测：assistant 非流式消息超过阈值时折叠
  const shouldCollapse = useMemo(() => {
    if (isStreaming || !isAssistant) return false;
    const content = message.content || '';
    return content.length > 2000 || content.split('\n').length > 40;
  }, [message.content, isStreaming, isAssistant]);

  return (
    <div
      className={cn(
        'group/message flex gap-3 px-4',
        isUser ? 'justify-end' : 'justify-start',
        className,
      )}
    >
      {/* ── Bot Avatar ── */}
      {isAssistant && (
        <div className="chat-avatar chat-avatar-bot mt-1 shrink-0">
          <Bot className="h-4 w-4" />
        </div>
      )}

      {/* ── Content Column ── */}
      <div
        className={cn(
          'flex flex-col gap-1 min-w-0 max-w-[78%]',
          isUser ? 'items-end' : 'items-start',
        )}
      >
        {/* ── Model Name Tag ── */}
        {isAssistant && !isStreaming && message.modelName && (
          <div className="chat-model-tag">
            <Bot className="h-3 w-3" />
            <span>{message.modelName}</span>
          </div>
        )}

        {/* ── Thinking Block ── */}
        {isAssistant && message.reasoningContent && (
          <ThinkingBlock content={message.reasoningContent} />
        )}

        {/* ── Bubble ── */}
        <div
          className={cn(
            'chat-bubble',
            isUser ? 'chat-bubble-user' : 'chat-bubble-assistant text-foreground',
          )}
        >
          {isAssistant && isStreaming ? (
            <StreamingContent content={message.content || ''} />
          ) : isAssistant ? (
            <div className={cn('relative', shouldCollapse && !expanded && 'msg-collapsed')}>
              <div className={PROSE_CLASSES}>
                <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={getMarkdownComponents()}>
                  {message.content}
                </ReactMarkdown>
              </div>
              {shouldCollapse && !expanded && <div className="msg-collapse-fade" />}
            </div>
          ) : (
            <div>
              <p className="whitespace-pre-wrap m-0">{message.content}</p>
              {message.attachments && message.attachments.length > 0 && (
                <div className="flex flex-col gap-2 mt-2.5">
                  {message.attachments.map((att, idx) =>
                    att.fileType.startsWith('image/') ? (
                      <InlineImageCard
                        key={idx}
                        src={att.url}
                        alt={att.fileName}
                        onClick={() => onImageClick?.(message.id, idx)}
                      />
                    ) : (
                      <div key={idx} className="chat-attachment-tag">
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="max-w-[150px] truncate">{att.fileName}</span>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Collapse Toggle ── */}
        {shouldCollapse && (
          <button className="msg-collapse-toggle" onClick={() => setExpanded((v) => !v)}>
            {expanded ? '收起' : '展开更多'}
          </button>
        )}

        {/* ── Stream Error ── */}
        {isAssistant && error && (
          <div
            className="flex items-start gap-2 rounded-lg px-3 py-2 text-xs"
            style={{
              background: 'oklch(0.637 0.208 25 / 0.06)',
              border: '1px solid oklch(0.637 0.208 25 / 0.12)',
              color: 'oklch(0.637 0.208 25)',
            }}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-medium">模型调用失败</p>
              <p className="opacity-80 mt-0.5">{error.message}</p>
            </div>
            {error.retryable && onRegenerate && (
              <button
                className="shrink-0 font-medium underline underline-offset-2 hover:opacity-80 cursor-pointer"
                onClick={onRegenerate}
              >
                重试
              </button>
            )}
          </div>
        )}

        {/* ── Action Bar ── */}
        {!isStreaming && (
          <div className={cn('chat-action-bar', isUser ? 'justify-end' : 'justify-start')}>
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button className="chat-action-btn" onClick={handleCopy}>
                    {copied ? (
                      <Check className="h-3 w-3" style={{ color: 'oklch(0.723 0.192 150)' }} />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>复制</TooltipContent>
              </Tooltip>

              {isUser && onEdit && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className="chat-action-btn"
                      onClick={() => onEdit(message.id, message.content)}
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>编辑</TooltipContent>
                </Tooltip>
              )}

              {isAssistant && onRegenerate && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="chat-action-btn" onClick={onRegenerate}>
                      <RefreshCw className="h-3 w-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>重新生成</TooltipContent>
                </Tooltip>
              )}

              {onDelete && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className="chat-action-btn chat-action-btn-danger"
                      onClick={() => onDelete(message.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>删除消息</TooltipContent>
                </Tooltip>
              )}

              {isAssistant && onArticleView && message.content.length > 500 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className="chat-action-btn"
                      onClick={() => onArticleView(message.content)}
                    >
                      <FileText className="h-3 w-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>长文阅读</TooltipContent>
                </Tooltip>
              )}

              {isAssistant &&
                onTTSPlay &&
                (() => {
                  const isThisActive = ttsActiveMessageId === message.id;
                  const state = isThisActive ? ttsAudioState : 'idle';
                  if (state === 'loading')
                    return (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button className="chat-action-btn" disabled>
                            <Loader2 className="h-3 w-3 animate-spin" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>加载中...</TooltipContent>
                      </Tooltip>
                    );
                  if (state === 'playing')
                    return (
                      <>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button className="chat-action-btn" onClick={onTTSPause}>
                              <Pause className="h-3 w-3" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>暂停</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button className="chat-action-btn" onClick={onTTSStop}>
                              <Square className="h-3 w-3 fill-current" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>停止</TooltipContent>
                        </Tooltip>
                      </>
                    );
                  if (state === 'paused')
                    return (
                      <>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button className="chat-action-btn" onClick={onTTSResume}>
                              <Play className="h-3 w-3" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>继续</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button className="chat-action-btn" onClick={onTTSStop}>
                              <Square className="h-3 w-3 fill-current" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>停止</TooltipContent>
                        </Tooltip>
                      </>
                    );
                  return (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          className="chat-action-btn"
                          onClick={() => onTTSPlay?.(message.id, message.content)}
                        >
                          <Volume2 className="h-3 w-3" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>播放语音</TooltipContent>
                    </Tooltip>
                  );
                })()}
            </TooltipProvider>
          </div>
        )}

        {/* ── Timestamp ── */}
        {!isStreaming && message.createdAt && (
          <div className={cn('chat-timestamp', isUser ? 'text-right' : 'text-left')}>
            {formatTimestamp(message.createdAt, isFirstInDay)}
          </div>
        )}

        {/* ── Token Usage ── */}
        {isAssistant &&
          !isStreaming &&
          message.usage &&
          (message.usage.input_tokens || message.usage.output_tokens) && (
            <div className="chat-token-usage">
              {message.usage.input_tokens != null && (
                <span>输入 {message.usage.input_tokens} tokens</span>
              )}
              {message.usage.input_tokens != null && message.usage.output_tokens != null && (
                <span> · </span>
              )}
              {message.usage.output_tokens != null && (
                <span>输出 {message.usage.output_tokens} tokens</span>
              )}
            </div>
          )}
      </div>

      {/* ── User Avatar ── */}
      {isUser && (
        <div className="chat-avatar chat-avatar-user mt-1 shrink-0">
          {message.userAvatarUrl ? (
            <img
              src={message.userAvatarUrl}
              alt=""
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <User className="h-4 w-4" />
          )}
        </div>
      )}
    </div>
  );
};

export const MessageItem = memo(MessageItemBase, (prev, next) => {
  // 流式消息始终重渲染
  if (prev.message.id === next.streamingMessageId) return false;
  if (prev.streamingMessageId !== next.streamingMessageId) return false;
  // 比较所有影响渲染的字段
  return (
    prev.message.id === next.message.id &&
    prev.message.content === next.message.content &&
    prev.message.role === next.message.role &&
    prev.message.reasoningContent === next.message.reasoningContent &&
    prev.message.modelName === next.message.modelName &&
    prev.message.userAvatarUrl === next.message.userAvatarUrl &&
    prev.message.createdAt === next.message.createdAt &&
    prev.isFirstInDay === next.isFirstInDay &&
    // 附件浅比较（引用相同则跳过）
    prev.message.attachments === next.message.attachments &&
    // TTS 状态
    prev.ttsActiveMessageId === next.ttsActiveMessageId &&
    prev.ttsAudioState === next.ttsAudioState &&
    // 错误状态
    prev.error === next.error
  );
});
