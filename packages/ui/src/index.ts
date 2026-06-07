// ── lib ──
export { cn } from './lib/utils';

// ── shadcn/ui components ──
export { Button, buttonVariants } from './components/button';
export type { ButtonProps } from './components/button';

export { Input } from './components/input';

export { ScrollArea, ScrollBar } from './components/scroll-area';

export { Separator } from './components/separator';

export { Avatar, AvatarImage, AvatarFallback } from './components/avatar';

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from './components/tooltip';

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from './components/sheet';

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
} from './components/dropdown-menu';

export { Tabs, TabsList, TabsTrigger, TabsContent } from './components/tabs';

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor } from './components/popover';

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from './components/alert-dialog';

// ── General components ──
export { EmptyState } from './empty-state';
export type { EmptyStateProps } from './empty-state';

export { ErrorState } from './error-state';
export type { ErrorStateProps } from './error-state';

export { LoadingSkeleton } from './loading-skeleton';
export type { LoadingSkeletonProps } from './loading-skeleton';

export { Spinner } from './spinner';
export type { SpinnerProps } from './spinner';

// ── Chat components ──
export { ChatPanel } from './chat/chat-panel';
export type { ChatPanelProps, RoleOption } from './chat/chat-panel';

export { ChatLayout } from './chat/chat-layout';
export type { ChatLayoutProps, ConversationItem } from './chat/chat-layout';

export { ModelConfigModal, ModelConfigForm } from './chat/model-config-modal';
export type {
  ModelConfigModalProps,
  ModelConfigFormProps,
  UserModelConfigItem,
} from './chat/model-config-modal';
export { MODEL_PROVIDERS, PROVIDER_COLORS } from './chat/model-config-modal';

export { ChatInput } from './chat/chat-input';
export type { ChatInputProps, AttachmentItem } from './chat/chat-input';

export { ModelSelector } from './chat/model-selector';
export type { ModelSelectorProps } from './chat/model-selector';

export { MessageList } from './chat/message-list';
export type { MessageListProps } from './chat/message-list';

export { MessageItem } from './chat/message-item';
export { CodeBlock } from './chat/code-block';
export type { CodeBlockProps } from './chat/code-block';
export { ThinkingBlock } from './chat/thinking-block';
export { MermaidChart } from './chat/mermaid-chart';
export { ArticlePanel } from './chat/article-panel';
export { TypewriterText } from './chat/typewriter-text';
export { InlineImageCard } from './chat/inline-image-card';
export type { InlineImageCardProps } from './chat/inline-image-card';
export { ImageLightbox } from './chat/image-lightbox';
export type { ImageLightboxProps } from './chat/image-lightbox';
export { AppShell } from './app-shell';

export { ThemeToggle } from './theme-toggle';
export type { MessageItemProps, MessageData } from './chat/message-item';
