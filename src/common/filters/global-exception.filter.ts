import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const payload = isHttpException ? exception.getResponse() : undefined;
    const message =
      typeof payload === 'string'
        ? payload
        : ((payload as { message?: string })?.message ??
          'Internal server error');

    response.status(status).json({
      errorCode: isHttpException ? 'HTTP_ERROR' : 'INTERNAL_ERROR',
      message,
      correlationId: request.headers['x-correlation-id'] ?? null,
      retriable: status >= 500,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
