import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { LoggerService } from '@fatnet-service/logger';
import type { ErrorResponse } from '@fatnet/shared-schemas';
import { getErrorCodeMeta } from '@fatnet/shared-schemas';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new LoggerService('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      let code: string;
      let message: string;
      let detail: unknown;

      if (typeof exceptionResponse === 'string') {
        code = 'SERVICE_UNAVAILABLE';
        message = exceptionResponse;
      } else {
        const body = exceptionResponse as Record<string, unknown>;
        // NestJS 内置 HttpException 返回 { statusCode, message, error }，无 code 字段
        // 需要根据 statusCode 映射到正确的 error code
        if (body.code && typeof body.code === 'string') {
          code = body.code;
        } else if (status === 401) {
          code = 'AUTH_ERROR';
        } else if (status === 403) {
          code = 'AUTH_ERROR';
        } else {
          code = 'SERVICE_UNAVAILABLE';
        }
        // NestJS 内置异常的 message 可能是 string 或 string[]
        const rawMessage = body.message;
        message = Array.isArray(rawMessage)
          ? rawMessage.join('; ')
          : (rawMessage as string) || '未知错误';
        detail = body.detail;
      }

      // 如果 code 不在注册表中，使用元数据中的默认 httpStatus
      const meta = getErrorCodeMeta(code);
      const finalStatus = meta.httpStatus !== 500 ? meta.httpStatus : status;

      return response.status(finalStatus).json({
        success: false,
        error: {
          code,
          message,
          ...(detail !== undefined ? { detail } : {}),
        } satisfies ErrorResponse,
      });
    }

    this.logger.error('Unhandled exception', {
      error: exception instanceof Error ? exception.message : String(exception),
      stack: exception instanceof Error ? exception.stack : undefined,
    });

    // Prisma 验证错误 → 400
    const isPrismaValidationError =
      exception instanceof Error && exception.name === 'PrismaClientValidationError';
    const isPrismaKnownError =
      exception instanceof Error && exception.name === 'PrismaClientKnownRequestError';

    if (isPrismaValidationError) {
      return response.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'INVALID_PARAMS',
          message: '请求参数无效',
        } satisfies ErrorResponse,
      });
    }

    if (isPrismaKnownError) {
      return response.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'DB_ERROR',
          message: '数据库操作失败',
        } satisfies ErrorResponse,
      });
    }

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: '服务暂时不可用',
      } satisfies ErrorResponse,
    });
  }
}
