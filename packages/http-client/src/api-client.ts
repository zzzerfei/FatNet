import axios from 'axios';
import {
  getErrorCodeCategory,
  getErrorCodeMeta,
  type ErrorCategory,
  type ErrorResponse,
} from '@fatnet/shared-schemas';

let loginUrl = '/login';

export function setLoginUrl(url: string) {
  loginUrl = url;
}

// ── 可注入的错误处理器 ──

export interface ErrorHandlerContext {
  error: ErrorResponse;
  category: ErrorCategory;
  meta: ReturnType<typeof getErrorCodeMeta>;
}

/** 全局错误处理器，由应用层注入具体 UI 逻辑 */
let globalErrorHandler: ((ctx: ErrorHandlerContext) => void) | null = null;

/** 注册全局错误处理器（由 app-web 在启动时调用） */
export function registerErrorHandler(handler: (ctx: ErrorHandlerContext) => void) {
  globalErrorHandler = handler;
}

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 300000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  return config;
});

// ── 分类分发 ──

function dispatchByCategory(error: ErrorResponse) {
  const category = getErrorCodeCategory(error.code);
  const meta = getErrorCodeMeta(error.code);

  // 优先使用注入的处理器
  if (globalErrorHandler) {
    globalErrorHandler({ error, category, meta });
    return;
  }

  // 兜底：AUTH 类直接跳转登录
  if (category === 'AUTH' && typeof window !== 'undefined') {
    const isLoginPage = window.location.pathname === '/login';
    if (!isLoginPage) {
      window.location.href = loginUrl;
    }
  }
}

// ── 响应拦截器 ──

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const errorData = error.response?.data?.error as ErrorResponse | undefined;

    if (errorData?.code) {
      // 结构化错误响应：按分类处理
      dispatchByCategory(errorData);
      return Promise.reject(new Error(errorData.message));
    }

    // 兼容旧格式：401 跳转登录
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        const isLoginPage = window.location.pathname === '/login';
        const isAuthMe = error.config?.url === '/auth/me';
        if (!isLoginPage && !isAuthMe) {
          window.location.href = loginUrl;
        }
      }
      return Promise.reject(new Error('未登录'));
    }

    const message = error.response?.data?.message || error.message || '请求失败';
    return Promise.reject(new Error(message));
  },
);

// ── SSE 客户端 ──

export interface SSEOptions {
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  onMessage: (data: string) => void;
  onDone?: () => void;
  onError?: (error: Error) => void;
}

/**
 * SSE 流式请求客户端
 *
 * 使用 fetch + ReadableStream 解析 SSE 事件流。
 * axios 不支持流式读取，因此直接使用 fetch（这是 SSE 场景下的合理选择）。
 */
export async function sse(url: string, options: SSEOptions): Promise<void> {
  const { body, headers = {}, signal, onMessage, onDone, onError } = options;

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : '';

  try {
    const response = await fetch(url.startsWith('/') ? `/api${url}` : url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`SSE request failed: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;
          onMessage(data);
        }
      }
    }

    // 处理剩余 buffer
    if (buffer.startsWith('data: ') && buffer.slice(6) !== '[DONE]') {
      onMessage(buffer.slice(6));
    }

    onDone?.();
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      onDone?.();
      return;
    }
    const error = err instanceof Error ? err : new Error(String(err));
    onError?.(error);
  }
}
