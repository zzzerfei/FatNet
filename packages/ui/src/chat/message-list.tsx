import { useRef, useEffect, useState, useCallback } from 'react';
import { Loader2, ArrowDown, Sparkles, MessageSquare, AlertCircle } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { cn } from '../lib/utils';
import { ErrorState } from '../error-state';
import { MessageItem } from './message-item';
import { TypewriterText } from './typewriter-text';
import type { MessageData } from './message-item';
import { shouldShowDateSeparator, formatDateSeparator } from './timestamp-utils';

export interface MessageListProps {
  messages: MessageData[];
  streamingMessageId?: string | null;
  isLoading?: boolean;
  error?: { message: string } | null;
  /** 流式错误（展示在 AI 气泡内，而非全屏） */
  streamError?: { message: string; retryable?: boolean } | null;
  onRetry?: () => void;
  onCopy?: (content: string, id: string) => void;
  onEdit?: (id: string, content: string) => void;
  onRegenerate?: () => void;
  onDelete?: (id: string) => void;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  hasMore?: boolean;
  renderMessage?: (message: MessageData) => React.ReactNode;
  className?: string;
}

const SCROLL_THRESHOLD = 80;
const ESTIMATED_ROW_HEIGHT = 80;

/** 虚拟列表行：消息或日期分隔符 */
type VirtualRow =
  | { type: 'separator'; date: Date; id: string }
  | { type: 'message'; message: MessageData; isFirstInDay: boolean; idx: number; id: string }
  | { type: 'error'; id: string };

export function MessageList({
  messages,
  streamingMessageId,
  isLoading,
  error,
  streamError,
  onRetry,
  onCopy,
  onEdit,
  onRegenerate,
  onDelete,
  onLoadMore,
  isLoadingMore,
  hasMore,
  renderMessage,
  className,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isAutoScrollRef = useRef(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const renderedIdsRef = useRef<Set<string>>(new Set());

  // 构建扁平化的虚拟行列表
  const rows: VirtualRow[] = [];
  for (let idx = 0; idx < messages.length; idx++) {
    const msg = messages[idx];
    const prevMsg = idx > 0 ? messages[idx - 1] : null;
    const showSeparator = shouldShowDateSeparator(msg.createdAt, prevMsg?.createdAt ?? null);
    if (showSeparator && msg.createdAt) {
      rows.push({ type: 'separator', date: msg.createdAt, id: `sep-${msg.id}` });
    }
    rows.push({ type: 'message', message: msg, isFirstInDay: showSeparator, idx, id: msg.id });
  }
  // 独立错误气泡
  if (streamError && !streamingMessageId) {
    rows.push({ type: 'error', id: 'inline-error' });
  }

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) => {
      const row = rows[index];
      if (row?.type === 'separator') return 40;
      if (row?.type === 'error') return 80;
      // 消息高度估算：基于内容长度
      const content = row?.type === 'message' ? row.message.content : '';
      const lines = content.split('\n').length;
      return Math.max(ESTIMATED_ROW_HEIGHT, lines * 24 + 40);
    },
    overscan: 5,
  });

  // 消息列表清空时重置动画追踪
  useEffect(() => {
    if (messages.length === 0) {
      renderedIdsRef.current.clear();
    }
  }, [messages.length]);

  // 流式输出时自动滚到底部
  const lastContentSignature = messages.map((m) => m.content.length).join(',');
  useEffect(() => {
    if (!isAutoScrollRef.current) return;
    if (rows.length === 0) return;
    virtualizer.scrollToIndex(rows.length - 1, { align: 'end' });
  }, [lastContentSignature, messages.length, rows.length, virtualizer]);

  // 新消息时自动滚到底部
  useEffect(() => {
    if (messages.length === 0 || isLoading) return;
    isAutoScrollRef.current = true;
    virtualizer.scrollToIndex(rows.length - 1, { align: 'end' });
  }, [messages.length, isLoading, rows.length, virtualizer]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distance <= SCROLL_THRESHOLD;
    isAutoScrollRef.current = near;
    setShowScrollBtn(!near);
    if (el.scrollTop <= 80 && hasMore && !isLoadingMore) {
      onLoadMore?.();
    }
  }, [hasMore, isLoadingMore, onLoadMore]);

  const scrollToBottom = useCallback(() => {
    isAutoScrollRef.current = true;
    if (rows.length > 0) {
      virtualizer.scrollToIndex(rows.length - 1, { align: 'end' });
    }
    setShowScrollBtn(false);
  }, [rows.length, virtualizer]);

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-0 px-4">
        <ErrorState title="加载失败" description={error.message} onRetry={onRetry} />
      </div>
    );
  }

  return (
    <div className={cn('relative flex-1 min-h-0 overflow-hidden', className)}>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="absolute inset-0 overflow-y-auto overflow-x-hidden"
        style={{ scrollbarGutter: 'stable' }}
      >
        {/* ── Background aurora ── */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <div
            className="absolute animate-aurora-blue chat-aurora-blue"
            style={{
              top: '-20%',
              left: '-15%',
              width: '60%',
              height: '50%',
              borderRadius: '50%',
              background:
                'radial-gradient(circle, oklch(0.72 0.14 265 / 0.07) 0%, oklch(0.72 0.14 265 / 0.02) 40%, transparent 70%)',
              filter: 'blur(80px)',
            }}
          />
          <div
            className="absolute animate-aurora-purple chat-aurora-purple"
            style={{
              top: '-10%',
              right: '-15%',
              width: '55%',
              height: '45%',
              borderRadius: '50%',
              background:
                'radial-gradient(circle, oklch(0.74 0.12 293 / 0.06) 0%, oklch(0.74 0.12 293 / 0.02) 40%, transparent 65%)',
              filter: 'blur(80px)',
            }}
          />
          <div
            className="absolute animate-aurora-cyan chat-aurora-cyan"
            style={{
              bottom: '5%',
              left: '25%',
              width: '50%',
              height: '30%',
              borderRadius: '50%',
              background:
                'radial-gradient(circle, oklch(0.80 0.08 215 / 0.05) 0%, transparent 55%)',
              filter: 'blur(70px)',
            }}
          />
        </div>

        {/* Loading more */}
        {isLoadingMore && (
          <div className="flex justify-center py-4 relative z-[1]">
            <div
              className="flex items-center gap-2 text-xs"
              style={{ color: 'var(--color-text-tertiary)' }}
            >
              <Loader2 className="h-3 w-3 animate-spin" />
              加载更多消息
            </div>
          </div>
        )}

        {/* Initial loading */}
        {isLoading && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 gap-4 relative z-[1]">
            <div className="chat-empty-icon animate-breathe">
              <Sparkles className="h-6 w-6" style={{ color: 'oklch(0.58 0.22 265)' }} />
            </div>
            <p className="text-sm" style={{ color: 'oklch(0.545 0.030 266)' }}>
              加载中...
            </p>
          </div>
        )}

        {!isLoading && messages.length === 0 && (
          <div className="flex items-center justify-center py-32 relative z-[1]">
            <div className="flex flex-col items-center gap-6 text-center">
              <div className="chat-empty-icon animate-float-slow">
                <MessageSquare className="h-10 w-10" style={{ color: 'oklch(0.58 0.22 265)' }} />
              </div>
              <div>
                <h3 className="text-xl font-bold font-heading gradient-text mb-2">开始对话</h3>
                <p
                  className="text-sm max-w-xs leading-relaxed"
                  style={{ color: 'oklch(0.545 0.030 266)' }}
                >
                  <TypewriterText text="输入你的第一个问题，AI 将为你解答" speed={50} />
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Virtual list */}
        {messages.length > 0 && (
          <div
            className="py-8 relative z-[1]"
            style={{ height: virtualizer.getTotalSize(), position: 'relative' }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const row = rows[virtualRow.index];

              return (
                <div
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  ref={virtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  {row?.type === 'separator' && (
                    <div className="chat-date-separator">
                      <span className="chat-date-separator-text">
                        {formatDateSeparator(row.date)}
                      </span>
                    </div>
                  )}

                  {row?.type === 'message' &&
                    (() => {
                      const msg = row.message;
                      const isStreamingMsg = msg.id === streamingMessageId;
                      const isNewMsg = !renderedIdsRef.current.has(msg.id);
                      if (isNewMsg) renderedIdsRef.current.add(msg.id);

                      return (
                        <div
                          className={cn(
                            'mb-5',
                            !isStreamingMsg && isNewMsg && 'animate-fade-in-up',
                          )}
                          style={
                            !isStreamingMsg && isNewMsg
                              ? { animationDelay: `${Math.min(row.idx * 30, 300)}ms` }
                              : undefined
                          }
                        >
                          {renderMessage ? (
                            renderMessage(msg)
                          ) : (
                            <MessageItem
                              message={msg}
                              streamingMessageId={streamingMessageId}
                              isFirstInDay={row.isFirstInDay}
                              onCopy={onCopy}
                              onEdit={onEdit}
                              onRegenerate={onRegenerate}
                              onDelete={onDelete}
                              error={isStreamingMsg && streamError ? streamError : undefined}
                            />
                          )}
                        </div>
                      );
                    })()}

                  {row?.type === 'error' && (
                    <div className="flex justify-start animate-fade-in-up mb-5">
                      <div
                        className="flex items-start gap-2 max-w-[80%] rounded-2xl px-4 py-3 text-sm"
                        style={{
                          background: 'oklch(0.97 0.005 266)',
                          border: '1px solid oklch(0.88 0.01 266)',
                        }}
                      >
                        <div className="flex-1 min-w-0">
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
                              <p className="opacity-80 mt-0.5">{streamError?.message}</p>
                            </div>
                            {streamError?.retryable && onRegenerate && (
                              <button
                                className="shrink-0 font-medium underline underline-offset-2 hover:opacity-80 cursor-pointer"
                                onClick={onRegenerate}
                              >
                                重试
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Scroll to bottom */}
      {showScrollBtn && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10">
          <button onClick={scrollToBottom} className="chat-scroll-btn animate-fade-in-up">
            <ArrowDown className="h-3 w-3" />
            回到底部
          </button>
        </div>
      )}
    </div>
  );
}
