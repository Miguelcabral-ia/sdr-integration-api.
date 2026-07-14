import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { MetricsService } from '../../metrics/metrics.service';

/**
 * Loga método, rota, tenant, duração e o requestId de toda chamada — a
 * principal ferramenta de debug quando algo dá errado durante a integração
 * do agente SDR (ex: "por que essa chamada às 14:32 falhou?") — e alimenta
 * as métricas Prometheus expostas em `/metrics`.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const { method, originalUrl, requestId, tenantId } = request;
    const route = `${context.getClass().name}#${context.getHandler().name}`;
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => this.finish(method, originalUrl, route, requestId, tenantId, start),
        error: (error) => this.finish(method, originalUrl, route, requestId, tenantId, start, error),
      }),
    );
  }

  private finish(
    method: string,
    url: string,
    route: string,
    requestId: string,
    tenantId: string | undefined,
    start: number,
    error?: { status?: number; getStatus?: () => number },
  ): void {
    const durationMs = Date.now() - start;
    const status = error?.status ?? error?.getStatus?.() ?? 200;

    this.metrics.recordHttpRequest(method, route, status, durationMs / 1000);

    const message = `${method} ${url} ${status} ${durationMs}ms reqId=${requestId} tenant=${tenantId ?? '-'}`;
    if (error) {
      this.logger.warn(message);
    } else {
      this.logger.log(message);
    }
  }
}
