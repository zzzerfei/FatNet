import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import { registerErrorHandler } from '@fatnet/http-client';
import type { ErrorHandlerContext } from '@fatnet/http-client';
import { App } from './App';
import './app.css';

// ── 注册全局错误处理器 ──
registerErrorHandler((ctx: ErrorHandlerContext) => {
  const { error, category } = ctx;
  switch (category) {
    case 'AUTH':
      toast.error(error.message);
      setTimeout(() => {
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }, 800);
      break;
    case 'RATE_LIMIT': {
      const detail = error.detail as { retryAfterSeconds?: number } | undefined;
      const retryAfter = detail?.retryAfterSeconds;
      if (retryAfter && retryAfter > 0) {
        let remaining = retryAfter;
        const toastId = toast.error(`${error.message}（${remaining}s 后可重试）`, {
          duration: retryAfter * 1000,
        });
        const timer = setInterval(() => {
          remaining--;
          if (remaining <= 0) {
            clearInterval(timer);
            toast.dismiss(toastId);
            toast.success('可以重试了');
          } else {
            toast.error(`${error.message}（${remaining}s 后可重试）`, {
              id: toastId,
              duration: (remaining + 1) * 1000,
            });
          }
        }, 1000);
      } else {
        toast.error(error.message);
      }
      break;
    }
    case 'CONTENT':
      toast.warning(error.message, { duration: 5000 });
      break;
    case 'NETWORK':
      toast.error(error.message, {
        action: {
          label: '重试',
          onClick: () => window.location.reload(),
        },
        duration: 8000,
      });
      break;
    case 'BUSINESS':
    case 'VALIDATION':
      toast.error(error.message);
      break;
    case 'LLM':
      // LLM 错误在流式场景由 chat-view 内联处理，此处仅处理非流式场景
      toast.error(error.message);
      break;
    default:
      toast.error(error.message || '未知错误');
  }
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element not found');
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
