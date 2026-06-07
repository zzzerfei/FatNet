import { useRef, useEffect, useCallback, useState } from 'react';
import {
  Send,
  Square,
  Mic,
  Paperclip,
  Wand2,
  Users,
  Check,
  X,
  Loader2,
  FileText,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../components/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '../components/popover';

export interface AttachmentItem {
  url: string;
  fileName: string;
  fileType: string;
  fileSize: number;
}

export interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  status?: 'ready' | 'submitted' | 'streaming' | 'error';
  placeholder?: string;
  disabled?: boolean;
  modelSelector?: React.ReactNode;
  attachments?: AttachmentItem[];
  onAttach?: (files: FileList | File[]) => void;
  onRemoveAttachment?: (index: number) => void;
  isUploading?: boolean;
  supportsVision?: boolean;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  className?: string;
  onBeautify?: () => void;
  isBeautifying?: boolean;
  beautifyEnabled?: boolean;
  isRecording?: boolean;
  recordingDuration?: number;
  audioLevel?: number;
  isSTTProcessing?: boolean;
  onMicStart?: () => void;
  onMicStop?: () => void;
  onMicCancel?: () => void;
  roleOptions?: { key: string; name: string }[];
  selectedPromptKey?: string;
  onSelectPromptKey?: (key: string | undefined) => void;
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  onStop,
  status = 'ready',
  placeholder = '发送消息，Enter 发送，Shift+Enter 换行...',
  disabled = false,
  modelSelector,
  attachments = [],
  onAttach,
  onRemoveAttachment,
  isUploading = false,
  supportsVision,
  onKeyDown,
  className,
  onBeautify,
  isBeautifying = false,
  beautifyEnabled = true,
  isRecording = false,
  recordingDuration = 0,
  audioLevel = 0,
  isSTTProcessing = false,
  onMicStart,
  onMicStop,
  onMicCancel,
  roleOptions = [],
  selectedPromptKey,
  onSelectPromptKey,
}: ChatInputProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [rolePopoverOpen, setRolePopoverOpen] = useState(false);
  const isStreaming = status === 'streaming' || status === 'submitted';

  const selectedRoleName = roleOptions.find((r) => r.key === selectedPromptKey)?.name;
  const hasRoles = roleOptions.length > 0;

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (onKeyDown) {
      onKeyDown(e);
    } else if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (value.trim() || attachments.length > 0) onSubmit();
    }
  };

  const handleFileSelect = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        onAttach?.(e.target.files);
        e.target.value = '';
      }
    },
    [onAttach],
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file') {
          const file = items[i].getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        onAttach?.(files);
      }
    },
    [onAttach],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropRef.current) dropRef.current.classList.add('ring-2', 'ring-accent-blue/30');
  }, []);

  const handleDragLeave = useCallback(() => {
    if (dropRef.current) dropRef.current.classList.remove('ring-2', 'ring-accent-blue/30');
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (dropRef.current) dropRef.current.classList.remove('ring-2', 'ring-accent-blue/30');
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        onAttach?.(e.dataTransfer.files);
      }
    },
    [onAttach],
  );

  const hasContent = value.trim().length > 0 || attachments.length > 0;

  return (
    <div className={cn('shrink-0 px-4 pb-4 pt-2', className)}>
      <div
        ref={dropRef}
        className="chat-input-container"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Attachment preview chips */}
        {attachments.length > 0 && (
          <div className="flex items-center gap-1.5 px-4 pt-3 pb-0 flex-wrap">
            {attachments.map((att, idx) => (
              <div key={idx} className="chat-attachment-tag">
                {att.fileType.startsWith('image/') ? (
                  <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 ring-1 ring-black/5">
                    <img
                      src={att.url}
                      alt={att.fileName}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                )}
                {!att.fileType.startsWith('image/') && (
                  <span className="max-w-[120px] truncate text-muted-foreground">
                    {att.fileName}
                  </span>
                )}
                <button
                  onClick={() => onRemoveAttachment?.(idx)}
                  className="shrink-0 text-muted-foreground/40 hover:text-destructive transition-colors cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {isUploading && (
              <div className="chat-attachment-tag text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> 上传中...
              </div>
            )}
          </div>
        )}

        {/* Textarea row */}
        <div className="flex items-end gap-2 px-4 pt-3 pb-2">
          <textarea
            ref={inputRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={isRecording ? '正在聆听...' : placeholder}
            rows={1}
            className="flex-1 bg-transparent outline-none resize-none text-sm text-foreground
                       placeholder:text-muted-foreground/50 min-w-0 py-1 leading-relaxed min-h-[24px] max-h-[200px] overflow-y-auto"
            disabled={isStreaming || disabled || isRecording}
          />
          {/* Send / Stop */}
          {isStreaming ? (
            <button
              onClick={onStop}
              className="chat-stop-btn h-8 w-8 rounded-xl shrink-0 flex items-center justify-center cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              onClick={onSubmit}
              disabled={!hasContent}
              className="chat-send-btn h-8 w-8 rounded-xl shrink-0 flex items-center justify-center cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Recording indicator */}
        {isRecording && (
          <div className="flex items-center gap-2 px-4 pb-2">
            <span
              className="text-xs font-mono tabular-nums font-medium"
              style={{ color: 'oklch(0.637 0.208 25)' }}
            >
              {String(Math.floor(recordingDuration / 60)).padStart(2, '0')}:
              {String(recordingDuration % 60).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-0.5 flex-1 h-5">
              {Array.from({ length: 20 }).map((_, i) => {
                const freq = Math.sin((i / 20) * Math.PI) * 0.6 + 0.4;
                const h = 4 + freq * 16 * audioLevel;
                return (
                  <div
                    key={i}
                    className="w-1 rounded-full transition-all duration-75"
                    style={{
                      height: `${Math.max(2, h)}px`,
                      opacity: 0.4 + audioLevel * 0.6,
                      background:
                        'linear-gradient(to top, oklch(0.606 0.219 293), oklch(0.58 0.22 265))',
                    }}
                  />
                );
              })}
            </div>
            <button className="chat-action-btn" onClick={onMicCancel}>
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Bottom toolbar */}
        <div className="flex items-center justify-between px-3 pb-2.5 min-w-0 gap-2">
          {/* Left: tools */}
          <div className="flex items-center gap-0.5 min-w-0 flex-1">
            <TooltipProvider delayDuration={400}>
              {/* Mic */}
              {isSTTProcessing ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="chat-action-btn" disabled>
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>识别中...</TooltipContent>
                </Tooltip>
              ) : isRecording ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="chat-action-btn chat-action-btn-danger" onClick={onMicStop}>
                      <Square className="h-3.5 w-3.5 fill-current" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>停止录音</TooltipContent>
                </Tooltip>
              ) : onMicStart ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className="chat-action-btn"
                      disabled={isStreaming || disabled}
                      onClick={onMicStart}
                    >
                      <Mic className="h-4 w-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>语音输入</TooltipContent>
                </Tooltip>
              ) : null}

              {/* Attach */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    className={cn('chat-action-btn', supportsVision === false && 'opacity-30')}
                    onClick={supportsVision === false ? undefined : handleFileSelect}
                    disabled={isStreaming || disabled || supportsVision === false}
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {supportsVision === false ? '当前模型不支持图片' : '上传附件'}
                </TooltipContent>
              </Tooltip>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                multiple
                accept="image/*,.pdf,.docx,.doc,.txt,.md,.csv,.json"
                onChange={handleFileChange}
              />

              {/* Beautify */}
              {onBeautify && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className={cn(
                        'chat-action-btn',
                        (!hasContent || !beautifyEnabled) && 'opacity-30',
                      )}
                      disabled={!hasContent || !beautifyEnabled || isBeautifying || isStreaming}
                      onClick={onBeautify}
                    >
                      {isBeautifying ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Wand2 className="h-4 w-4" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {beautifyEnabled ? '提示词美化' : '美化功能未启用'}
                  </TooltipContent>
                </Tooltip>
              )}

              {/* Role selector */}
              {hasRoles && (
                <Popover open={rolePopoverOpen} onOpenChange={setRolePopoverOpen}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <PopoverTrigger asChild>
                        <button
                          className={cn('chat-action-btn', selectedPromptKey && 'text-primary')}
                          disabled={isStreaming || disabled}
                        >
                          <Users className="h-4 w-4" />
                        </button>
                      </PopoverTrigger>
                    </TooltipTrigger>
                    <TooltipContent>
                      {selectedPromptKey ? `角色: ${selectedRoleName}` : '选择角色'}
                    </TooltipContent>
                  </Tooltip>
                  <PopoverContent
                    className="w-56 p-1 glass-strong rounded-xl"
                    align="start"
                    side="top"
                  >
                    <div className="text-xs font-medium text-muted-foreground px-2 py-1.5">
                      选择角色
                    </div>
                    <button
                      onClick={() => {
                        onSelectPromptKey?.(undefined);
                        setRolePopoverOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-colors cursor-pointer',
                        !selectedPromptKey
                          ? 'text-primary font-medium'
                          : 'text-foreground hover:bg-muted',
                      )}
                    >
                      {!selectedPromptKey && <Check className="h-3.5 w-3.5 shrink-0" />}
                      <span className={!selectedPromptKey ? 'flex-1' : 'flex-1 pl-5'}>
                        无角色（默认对话）
                      </span>
                    </button>
                    {roleOptions.map((r) => (
                      <button
                        key={r.key}
                        onClick={() => {
                          onSelectPromptKey?.(r.key);
                          setRolePopoverOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-colors cursor-pointer',
                          selectedPromptKey === r.key
                            ? 'text-primary font-medium'
                            : 'text-foreground hover:bg-muted',
                        )}
                      >
                        {selectedPromptKey === r.key ? (
                          <Check className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <span className="w-3.5 shrink-0" />
                        )}
                        <span className="flex-1 text-left">{r.name}</span>
                      </button>
                    ))}
                  </PopoverContent>
                </Popover>
              )}

              {/* Model selector */}
              {modelSelector}
            </TooltipProvider>
          </div>

          {/* Right: hint */}
          <p className="text-[10px] text-muted-foreground/40 shrink-0 pl-2">
            {isUploading ? '上传中...' : 'Enter 发送'}
          </p>
        </div>
      </div>
    </div>
  );
}
