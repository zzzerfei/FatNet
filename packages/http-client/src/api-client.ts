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
  timeout: 30000,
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
