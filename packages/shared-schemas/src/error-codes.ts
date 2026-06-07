/**
 * 统一的错误码定义 — 前后端共用
 *
 * 分层设计：ErrorCode → ErrorCategory → 元数据（httpStatus, userMessage, retryable）
 */

// ── 错误分类 ──
export type ErrorCategory =
  | 'AUTH'
  | 'RATE_LIMIT'
  | 'CONTENT'
  | 'NETWORK'
  | 'BUSINESS'
  | 'VALIDATION'
  | 'LLM';

// ── 错误码枚举 ──
export const ERROR_CODES = {
  // AUTH
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  AUTH_ERROR: 'AUTH_ERROR',

  // RATE_LIMIT
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  RATE_LIMIT: 'RATE_LIMIT',

  // CONTENT
  CONTENT_BLOCKED: 'CONTENT_BLOCKED',

  // NETWORK
  NETWORK_ERROR: 'NETWORK_ERROR',

  // BUSINESS
  MODEL_NOT_FOUND: 'MODEL_NOT_FOUND',
  CONVERSATION_NOT_FOUND: 'CONVERSATION_NOT_FOUND',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  UNSUPPORTED_FILE_TYPE: 'UNSUPPORTED_FILE_TYPE',

  // VALIDATION
  VALIDATION_ERROR: 'VALIDATION_ERROR',

  // LLM
  LLM_ERROR: 'LLM_ERROR',
  LLM_TIMEOUT: 'LLM_TIMEOUT',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

// ── 错误码元数据 ──
export interface ErrorCodeMeta {
  category: ErrorCategory;
  httpStatus: number;
  userMessage: string;
  retryable: boolean;
}

const ERROR_CODE_META: Record<ErrorCode, ErrorCodeMeta> = {
  // AUTH
  SESSION_EXPIRED: {
    category: 'AUTH',
    httpStatus: 401,
    userMessage: '登录已过期，请重新登录',
    retryable: false,
  },
  AUTH_ERROR: {
    category: 'AUTH',
    httpStatus: 401,
    userMessage: '认证失败，请重新登录',
    retryable: false,
  },

  // RATE_LIMIT
  QUOTA_EXCEEDED: {
    category: 'RATE_LIMIT',
    httpStatus: 429,
    userMessage: '请求过于频繁，请稍后重试',
    retryable: true,
  },
  RATE_LIMIT: {
    category: 'RATE_LIMIT',
    httpStatus: 429,
    userMessage: '请求频率超限，请稍后重试',
    retryable: true,
  },

  // CONTENT
  CONTENT_BLOCKED: {
    category: 'CONTENT',
    httpStatus: 451,
    userMessage: '内容已被安全系统拦截，请修改后重试',
    retryable: false,
  },

  // NETWORK
  NETWORK_ERROR: {
    category: 'NETWORK',
    httpStatus: 503,
    userMessage: '网络连接异常，请检查网络后重试',
    retryable: true,
  },

  // BUSINESS
  MODEL_NOT_FOUND: {
    category: 'BUSINESS',
    httpStatus: 404,
    userMessage: '模型不存在或已下线',
    retryable: false,
  },
  CONVERSATION_NOT_FOUND: {
    category: 'BUSINESS',
    httpStatus: 404,
    userMessage: '会话不存在',
    retryable: false,
  },
  FILE_TOO_LARGE: {
    category: 'BUSINESS',
    httpStatus: 413,
    userMessage: '文件大小超过限制',
    retryable: false,
  },
  UNSUPPORTED_FILE_TYPE: {
    category: 'BUSINESS',
    httpStatus: 415,
    userMessage: '不支持的文件类型',
    retryable: false,
  },

  // VALIDATION
  VALIDATION_ERROR: {
    category: 'VALIDATION',
    httpStatus: 400,
    userMessage: '请求参数错误',
    retryable: false,
  },

  // LLM
  LLM_ERROR: {
    category: 'LLM',
    httpStatus: 502,
    userMessage: '模型服务暂时不可用',
    retryable: true,
  },
  LLM_TIMEOUT: {
    category: 'LLM',
    httpStatus: 504,
    userMessage: '模型响应超时，请检查模型配置或更换模型后重试',
    retryable: true,
  },
  SERVICE_UNAVAILABLE: {
    category: 'LLM',
    httpStatus: 503,
    userMessage: '服务暂时不可用，请稍后重试',
    retryable: true,
  },
};

// ── 辅助函数 ──

/** 获取错误码的分类 */
export function getErrorCodeCategory(code: string): ErrorCategory {
  const meta = ERROR_CODE_META[code as ErrorCode];
  return meta?.category ?? 'NETWORK';
}

/** 获取错误码的完整元数据，未知码返回通用 NETWORK 类元数据 */
export function getErrorCodeMeta(code: string): ErrorCodeMeta {
  const meta = ERROR_CODE_META[code as ErrorCode];
  return (
    meta ?? {
      category: 'NETWORK' as const,
      httpStatus: 500,
      userMessage: '未知错误，请稍后重试',
      retryable: false,
    }
  );
}
