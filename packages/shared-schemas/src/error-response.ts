/**
 * 结构化错误响应格式 — 前后端共用
 *
 * 所有后端 API 错误响应统一使用此格式。
 */
export interface ErrorResponse {
  /** 错误码，对应 ERROR_CODES 中的枚举值 */
  code: string;
  /** 人类可读的错误描述 */
  message: string;
  /** 可选的额外上下文信息 */
  detail?: unknown;
}

/**
 * API 标准响应包装
 * 后端所有响应统一使用此格式
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ErrorResponse;
}
