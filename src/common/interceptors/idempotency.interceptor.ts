import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, of, tap } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Torna uma rota de criação segura para reenvio. Se o cliente mandar o header
 * `Idempotency-Key` e a mesma chave (por tenant) já tiver sido usada com
 * sucesso, devolve a resposta original em vez de executar o handler de novo —
 * essencial para o agente SDR poder reagir a timeout/erro de rede com um
 * retry simples sem duplicar contato/negócio/pedido no sistema do cliente.
 *
 * Sem o header, o comportamento é o de sempre (nenhuma garantia de idempotência).
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();
    const key = request.headers['idempotency-key'];
    if (!key || typeof key !== 'string') {
      return next.handle();
    }

    const tenantId = request.tenantId;
    const existing = await this.prisma.idempotencyKey.findUnique({
      where: { tenantId_key: { tenantId, key } },
    });
    if (existing) {
      return of(existing.responseBody);
    }

    return next.handle().pipe(
      tap((body) => {
        this.prisma.idempotencyKey
          .create({ data: { tenantId, key, statusCode: 201, responseBody: body ?? {} } })
          // Duas requisições concorrentes com a mesma chave podem colidir na constraint
          // única — a primeira a terminar "ganha", a outra segue sem quebrar a resposta.
          .catch(() => undefined);
      }),
    );
  }
}
