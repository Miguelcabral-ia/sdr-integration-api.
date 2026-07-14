import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { AxiosError } from 'axios';
import { Request, Response } from 'express';

interface ErrorBody {
  statusCode: number;
  message: string;
  error?: string;
  requestId?: string;
}

/**
 * Filtro global de exceções. Garante que toda resposta de erro tenha um
 * formato consistente (incluindo o requestId para correlação com os logs) e
 * que falhas nos sistemas externos (CRM/ERP) nunca vazem stack trace,
 * headers de autenticação ou payloads brutos do provider para quem chama a
 * API — apenas um 502/503 com uma mensagem segura.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { requestId?: string }>();
    const body = this.toErrorBody(exception, request?.requestId);

    if (body.statusCode >= 500) {
      this.logger.error(`[reqId=${body.requestId ?? '-'}] ${this.describe(exception)}`, (exception as Error)?.stack);
    }

    response.status(body.statusCode).json(body);
  }

  private toErrorBody(exception: unknown, requestId?: string): ErrorBody {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      const message =
        typeof response === 'string' ? response : ((response as { message?: string | string[] }).message ?? exception.message);
      return { statusCode: status, message: Array.isArray(message) ? message.join('; ') : message, requestId };
    }

    if (this.isAxiosError(exception)) {
      // Erro vindo de uma chamada HTTP a um conector externo (HubSpot, Omie, etc).
      // Nunca repassamos o corpo/headers originais: podem conter dados sensíveis do provider.
      const upstreamStatus = exception.response?.status;
      const isClientError = upstreamStatus !== undefined && upstreamStatus >= 400 && upstreamStatus < 500;
      return {
        statusCode: isClientError ? HttpStatus.BAD_GATEWAY : HttpStatus.SERVICE_UNAVAILABLE,
        error: 'Bad Gateway',
        message: 'Falha ao se comunicar com o sistema externo (CRM/ERP). Tente novamente em instantes.',
        requestId,
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Erro interno inesperado',
      requestId,
    };
  }

  private isAxiosError(exception: unknown): exception is AxiosError {
    return typeof exception === 'object' && exception !== null && (exception as AxiosError).isAxiosError === true;
  }

  private describe(exception: unknown): string {
    if (this.isAxiosError(exception)) {
      return `AxiosError ${exception.config?.method?.toUpperCase()} ${exception.config?.url} -> ${exception.response?.status}`;
    }
    return exception instanceof Error ? exception.message : String(exception);
  }
}
