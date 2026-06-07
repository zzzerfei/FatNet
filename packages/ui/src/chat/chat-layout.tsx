import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Loader2,
  MessageSquare,
  PanelLeftClose,
  PanelLeft,
  Sparkles,
  Search,
  Pin,
  MoreHorizontal,
  Pencil,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Input } from '../components/input';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '../components/sheet';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../components/dropdown-menu';
import { ChatPanel } from './chat-panel';
import type { ChatPanelProps } from './chat-panel';
import type { SearchHit } from './search-panel';
import type { ReactNode } from 'react';

export interface ConversationItem {
  id: string;
  title: string | null;
  pinned?: boolean;
}

export interface ChatLayoutProps extends ChatPanelProps {
  conversations: ConversationItem[];
  activeConversationId?: string;
  isCreatingConversation?: boolean;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onTogglePin?: (id: string) => void;
  onRenameConversation?: (id: string, title: string) => void;
  emptyConversationsText?: string;
  sidebarHeader?: ReactNode;
  /** 全局消息搜索 */
  onSearchMessages?: (query: string) => Promise<{ items: SearchHit[]; total: number }>;
}

export function ChatLayout({
  conversations,
  activeConversationId,
  isCreatingConversation,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onTogglePin,
  onRenameConversation,
  emptyConversationsText = '暂无对话',
  sidebarHeader,
  onSearchMessages,
  ...panelProps
}: ChatLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () =>
      typeof window !== 'undefined' && localStorage.getItem('chat-sidebar-collapsed') === 'true',
  );
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((v) => {
      const next = !v;
      localStorage.setItem('chat-sidebar-collapsed', String(next));
      return next;
    });
  }, []);

  const startRename = useCallback((id: string, currentTitle: string) => {
    setRenamingId(id);
    setRenameValue(currentTitle || '新对话');
  }, []);

  const confirmRename = useCallback(() => {
    if (renamingId && renameValue.trim() && onRenameConversation) {
      onRenameConversation(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue('');
  }, [renamingId, renameValue, onRenameConversation]);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  // ── Overlays ──
  const globalSearchOverlay = globalSearchOpen && onSearchMessages && (
    <GlobalSearchOverlay
      onSearch={onSearchMessages}
      onSelectHit={(conversationId) => {
        onSelectConversation(conversationId);
        setGlobalSearchOpen(false);
      }}
      onClose={() => setGlobalSearchOpen(false)}
    />
  );

  // ── Sidebar content ──
  const sidebar = (
    <div className="flex flex-col h-full chat-sidebar-panel">
      {/* New Chat + Search buttons */}
      <div className="px-4 pt-3 pb-3 shrink-0">
        <div className="flex items-center gap-2">
          <button
            className="chat-new-chat-btn"
            onClick={onNewConversation}
            disabled={isCreatingConversation}
          >
            {isCreatingConversation ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {isCreatingConversation ? '创建中...' : '新对话'}
          </button>
          {onSearchMessages && (
            <button
              className="chat-sidebar-search-trigger-btn"
              onClick={() => setGlobalSearchOpen(true)}
              title="搜索消息"
            >
              <Search className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="chat-sidebar-divider" />

      {/* Conversation List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2">
        {sidebarHeader}
        {conversations.length === 0 ? (
          <div className="py-16 text-center">
            <div className="chat-empty-icon mx-auto mb-4">
              <MessageSquare className="h-6 w-6" style={{ color: 'oklch(0.545 0.030 266)' }} />
            </div>
            <p className="text-xs px-4 leading-relaxed" style={{ color: 'oklch(0.545 0.030 266)' }}>
              {emptyConversationsText}
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {conversations.map((conv) => (
              <ConversationRow
                key={conv.id}
                conv={conv}
                isActive={conv.id === activeConversationId}
                isRenaming={renamingId === conv.id}
                renameValue={renameValue}
                renameInputRef={renameInputRef}
                onSelect={() => {
                  onSelectConversation(conv.id);
                  setMobileOpen(false);
                }}
                onRenameChange={setRenameValue}
                onRenameConfirm={confirmRename}
                onRenameCancel={() => setRenamingId(null)}
                onStartRename={() => startRename(conv.id, conv.title || '')}
                onDelete={() => onDeleteConversation(conv.id)}
                onTogglePin={onTogglePin ? () => onTogglePin(conv.id) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* Fixed bottom bar: logo + collapse */}
      <div className="shrink-0 chat-sidebar-footer">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="chat-sidebar-logo">
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-xs font-heading font-semibold tracking-tight gradient-text">
              FatNet
            </span>
          </div>
          <button className="chat-action-btn hidden md:flex" onClick={toggleSidebar}>
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  // ── Collapsed sidebar: quick actions ──
  const collapsedSidebar = sidebarCollapsed && (
    <aside className="chat-sidebar-collapsed-aside">
      <div className="flex flex-col items-center gap-1 py-3 h-full">
        <button onClick={toggleSidebar} className="chat-sidebar-collapsed-btn" title="展开侧边栏">
          <PanelLeft className="h-4 w-4" />
        </button>
        <button
          onClick={onNewConversation}
          className="chat-sidebar-collapsed-btn"
          title="新建对话"
          disabled={isCreatingConversation}
        >
          <Plus className="h-4 w-4" />
        </button>
        {onSearchMessages && (
          <button
            className="chat-sidebar-collapsed-btn"
            onClick={() => setGlobalSearchOpen(true)}
            title="搜索消息"
          >
            <Search className="h-4 w-4" />
          </button>
        )}
        <div className="flex-1" />
        <div className="chat-sidebar-collapsed-logo">
          <Sparkles className="h-3 w-3 text-white" />
        </div>
      </div>
    </aside>
  );

  return (
    <div className="h-full flex min-h-0">
      {!sidebarCollapsed && (
        <aside className="chat-sidebar-aside">
          <div className="chat-sidebar-inner">{sidebar}</div>
        </aside>
      )}
      {collapsedSidebar}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-[300px] p-0 border-r-0"
          style={{ background: 'transparent' }}
        >
          <SheetTitle className="sr-only">对话列表</SheetTitle>
          <SheetDescription className="sr-only">选择或创建对话</SheetDescription>
          {sidebar}
        </SheetContent>
      </Sheet>
      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative chat-scene">
        <div className="flex-1 min-h-0 flex flex-col w-full max-w-5xl mx-auto">
          <ChatPanel {...panelProps} />
        </div>
      </div>
      {globalSearchOverlay}
    </div>
  );
}

/* ── Conversation Row ── */
interface ConversationRowProps {
  conv: ConversationItem;
  isActive: boolean;
  isRenaming: boolean;
  renameValue: string;
  renameInputRef: React.RefObject<HTMLInputElement | null>;
  onSelect: () => void;
  onRenameChange: (v: string) => void;
  onRenameConfirm: () => void;
  onRenameCancel: () => void;
  onStartRename: () => void;
  onDelete: () => void;
  onTogglePin?: () => void;
}

function ConversationRow({
  conv,
  isActive,
  isRenaming,
  renameValue,
  renameInputRef,
  onSelect,
  onRenameChange,
  onRenameConfirm,
  onRenameCancel,
  onStartRename,
  onDelete,
  onTogglePin,
}: ConversationRowProps) {
  if (isRenaming) {
    return (
      <div className="chat-sidebar-item chat-sidebar-item-renaming">
        <MessageSquare className="h-4 w-4 shrink-0 opacity-40" />
        <Input
          ref={renameInputRef}
          type="text"
          value={renameValue}
          onChange={(e) => onRenameChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onRenameConfirm();
            if (e.key === 'Escape') onRenameCancel();
          }}
          className="flex-1 h-7 text-sm border-0 bg-transparent focus-visible:ring-0 px-1"
          onClick={(e) => e.stopPropagation()}
        />
        <button
          className="shrink-0 h-6 px-2 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          onClick={(e) => {
            e.stopPropagation();
            onRenameConfirm();
          }}
        >
          确定
        </button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'chat-sidebar-item group',
        isActive && 'chat-sidebar-item-active',
        !isActive && conv.pinned && 'chat-sidebar-item-pinned',
      )}
      onClick={onSelect}
    >
      <MessageSquare
        className={cn('h-4 w-4 shrink-0', isActive ? '' : 'opacity-40')}
        style={isActive ? { color: 'oklch(0.58 0.22 265)' } : undefined}
      />
      <span className="flex-1 truncate">{conv.title || '新对话'}</span>
      {conv.pinned && (
        <Pin className="h-3 w-3 shrink-0 -rotate-45" style={{ color: 'oklch(0.58 0.22 265)' }} />
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="chat-sidebar-more-btn" onClick={(e) => e.stopPropagation()}>
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuItem
            className="gap-2 cursor-pointer"
            onSelect={(e) => {
              e.preventDefault();
              onStartRename();
            }}
          >
            <Pencil className="h-3.5 w-3.5" /> 重命名
          </DropdownMenuItem>
          {onTogglePin && (
            <DropdownMenuItem className="gap-2 cursor-pointer" onSelect={onTogglePin}>
              <Pin className="h-3.5 w-3.5 -rotate-45" /> {conv.pinned ? '取消置顶' : '置顶'}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="gap-2 text-destructive focus:text-destructive cursor-pointer"
            onSelect={onDelete}
          >
            <Trash2 className="h-3.5 w-3.5" /> 删除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/* ── Global Search Overlay ── */
interface GlobalSearchOverlayProps {
  onSearch: (query: string) => Promise<{ items: SearchHit[]; total: number }>;
  onSelectHit: (conversationId: string) => void;
  onClose: () => void;
}

function GlobalSearchOverlay({ onSearch, onSelectHit, onClose }: GlobalSearchOverlayProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchHit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleQueryChange = useCallback(
    (value: string) => {
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (!value.trim()) {
        setResults([]);
        setTotal(0);
        return;
      }
      debounceRef.current = setTimeout(async () => {
        setLoading(true);
        try {
          const res = await onSearch(value.trim());
          setResults(res.items);
          setTotal(res.total);
        } catch {
          setResults([]);
          setTotal(0);
        } finally {
          setLoading(false);
        }
      }, 300);
    },
    [onSearch],
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function snippet(content: string, q: string, maxLen = 120): string {
    const idx = content.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return content.slice(0, maxLen) + (content.length > maxLen ? '...' : '');
    const start = Math.max(0, idx - 30);
    const end = Math.min(content.length, idx + q.length + 60);
    return (
      (start > 0 ? '...' : '') + content.slice(start, end) + (end < content.length ? '...' : '')
    );
  }

  function highlightMatch(text: string, q: string): ReactNode {
    if (!q.trim()) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="search-highlight">{text.slice(idx, idx + q.length)}</mark>
        {text.slice(idx + q.length)}
      </>
    );
  }

  return (
    <div className="global-search-overlay" onClick={onClose}>
      <div className="global-search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="global-search-header">
          <div className="search-icon-wrapper">
            <Search className="h-4 w-4" style={{ color: 'oklch(0.58 0.22 265)' }} />
          </div>
          <Input
            ref={inputRef}
            type="text"
            placeholder="搜索所有消息..."
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            className="flex-1 h-7 border-0 bg-transparent focus-visible:ring-0 text-sm"
          />
          {loading && (
            <Loader2
              className="h-3.5 w-3.5 animate-spin"
              style={{ color: 'oklch(0.58 0.22 265)' }}
            />
          )}
          <kbd className="global-search-kbd">ESC</kbd>
        </div>
        <div className="global-search-results">
          {!query.trim() && (
            <div className="py-12 text-center">
              <div className="search-empty-icon mx-auto mb-3">
                <Search className="h-5 w-5" style={{ color: 'oklch(0.545 0.030 266)' }} />
              </div>
              <p className="text-xs" style={{ color: 'oklch(0.545 0.030 266)' }}>
                输入关键词搜索所有对话消息
              </p>
            </div>
          )}
          {query.trim() && !loading && results.length === 0 && (
            <div className="py-12 text-center">
              <div className="search-empty-icon mx-auto mb-3">
                <MessageSquare className="h-5 w-5" style={{ color: 'oklch(0.545 0.030 266)' }} />
              </div>
              <p className="text-xs" style={{ color: 'oklch(0.545 0.030 266)' }}>
                未找到匹配的消息
              </p>
            </div>
          )}
          {results.map((hit) => (
            <button
              key={hit.id}
              className="global-search-result-item"
              onClick={() => {
                onSelectHit(hit.conversationId);
                onClose();
              }}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <MessageSquare
                  className="h-3 w-3 shrink-0"
                  style={{ color: 'oklch(0.58 0.22 265)' }}
                />
                <span
                  className="text-xs font-medium truncate"
                  style={{ color: 'oklch(0.58 0.22 265)' }}
                >
                  {hit.conversationTitle || '新对话'}
                </span>
                <span className="search-role-tag">{hit.role === 'user' ? '你' : 'AI'}</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'oklch(0.4 0.02 270)' }}>
                {highlightMatch(snippet(hit.content, query), query)}
              </p>
            </button>
          ))}
          {total > results.length && (
            <div className="py-3 text-center text-xs" style={{ color: 'oklch(0.545 0.030 266)' }}>
              共 {total} 条结果，显示前 {results.length} 条
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
