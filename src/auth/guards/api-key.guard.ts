import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiKeysService } from '../api-keys.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * Guard global: exige um header `x-api-key` válido (e não expirado/revogado)
 * em toda rota, exceto as marcadas com `@Public()`. O tenantId nunca é lido
 * de um header livre — ele é resolvido a partir da chave autenticada e
 * anexado à request, junto com os escopos concedidos a ela (checados depois
 * pelo `ScopesGuard`), para que um tenant não consiga se passar por outro
 * nem uma chave agir além do que foi autorizada.
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'];
    if (!apiKey || typeof apiKey !== 'string') {
      throw new UnauthorizedException('Header "x-api-key" é obrigatório');
    }

    const resolved = await this.apiKeysService.resolveTenantId(apiKey);
    if (!resolved) {
      throw new UnauthorizedException('API key inválida, expirada ou revogada');
    }

    request.tenantId = resolved.tenantId;
    request.apiKeyScopes = resolved.scopes;
    return true;
  }
}
