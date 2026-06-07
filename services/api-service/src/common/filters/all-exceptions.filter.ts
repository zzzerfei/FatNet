import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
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
        code = (body.code as string) || 'SERVICE_UNAVAILABLE';
        message = (body.message as string) || '未知错误';
        detail = body.detail;
      }

      // 如果 code 不在注册表中，使用元数据中的默认 httpStatus
      const meta = getErrorCodeMeta(code);
      const finalStatus = meta.httpStatus !== 500 ? meta.httpStatus : status;

      return response.status(finalStatus).json({
        success: false,
        error: { code, message, ...(detail !== undefined ? { detail } : {}) } satisfies ErrorResponse,
      });
    }

    this.logger.error('Unhandled exception', {
      error: exception instanceof Error ? exception.message : String(exception),
      stack: exception instanceof Error ? exception.stack : undefined,
    });

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: '服务暂时不可用',
      } satisfies ErrorResponse,
    });
  }
}
