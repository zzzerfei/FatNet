"""
全局异常处理器 — 将所有错误统一包装为 ErrorResponse 格式
"""

import logging
from fastapi import Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

logger = logging.getLogger(__name__)

# 错误码 → (http_status, user_message) 映射
ERROR_CODE_MAP: dict[str, tuple[int, str]] = {
    "SESSION_EXPIRED": (401, "登录已过期，请重新登录"),
    "AUTH_ERROR": (401, "认证失败，请重新登录"),
    "QUOTA_EXCEEDED": (429, "请求过于频繁，请稍后重试"),
    "RATE_LIMIT": (429, "请求频率超限，请稍后重试"),
    "CONTENT_BLOCKED": (451, "内容已被安全系统拦截，请修改后重试"),
    "NETWORK_ERROR": (503, "网络连接异常，请检查网络后重试"),
    "MODEL_NOT_FOUND": (404, "模型不存在或已下线"),
    "CONVERSATION_NOT_FOUND": (404, "会话不存在"),
    "FILE_TOO_LARGE": (413, "文件大小超过限制"),
    "UNSUPPORTED_FILE_TYPE": (415, "不支持的文件类型"),
    "VALIDATION_ERROR": (400, "请求参数错误"),
    "LLM_ERROR": (502, "模型服务暂时不可用"),
    "SERVICE_UNAVAILABLE": (503, "服务暂时不可用，请稍后重试"),
}


def _build_error_response(code: str, message: str, detail: object = None) -> dict[str, object]:
    """构建统一错误响应体"""
    error: dict[str, object] = {"code": code, "message": message}
    if detail is not None:
        error["detail"] = detail
    return {"success": False, "error": error}


async def http_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """处理 FastAPI HTTPException"""
    from fastapi import HTTPException

    if not isinstance(exc, HTTPException):
        return await generic_exception_handler(request, exc)

    detail = exc.detail
    code: str = "SERVICE_UNAVAILABLE"
    message: str = "未知错误"
    extra_detail: object = None

    if isinstance(detail, dict):
        code = detail.get("code", "SERVICE_UNAVAILABLE")
        message = detail.get("message", "未知错误")
        extra_detail = detail.get("detail")
    elif isinstance(detail, str):
        message = detail

    # 从注册表查找正确的 http status
    mapped = ERROR_CODE_MAP.get(code)
    status_code = mapped[0] if mapped else exc.status_code

    return JSONResponse(
        status_code=status_code,
        content=_build_error_response(code, message, extra_detail),
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """处理请求验证错误"""
    errors = exc.errors()
    return JSONResponse(
        status_code=400,
        content=_build_error_response(
            code="VALIDATION_ERROR",
            message="请求参数错误",
            detail=errors,
        ),
    )


async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """处理所有未捕获的异常"""
    logger.error(
        "Unhandled exception",
        extra={"error": str(exc)},
        exc_info=True,
    )
    return JSONResponse(
        status_code=500,
        content=_build_error_response(
            code="SERVICE_UNAVAILABLE",
            message="服务暂时不可用",
        ),
    )
