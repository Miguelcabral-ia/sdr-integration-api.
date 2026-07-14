import { createParamDecorator, ExecutionContext, InternalServerErrorException } from '@nestjs/common';

/**
 * Retorna o tenant autenticado na requisição atual. O valor é resolvido pelo
 * `ApiKeyGuard` a partir da API key enviada em `x-api-key` — nunca de um
 * header de texto livre — para que um tenant não consiga se passar por outro.
 * Só pode ser usado em rotas protegidas pelo guard (o padrão da aplicação).
 */
export const TenantId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest();
  if (!request.tenantId) {
    throw new InternalServerErrorException(
      'TenantId solicitado em uma rota sem ApiKeyGuard ativo — verifique se a rota não está marcada como @Public()',
    );
  }
  return request.tenantId;
});
