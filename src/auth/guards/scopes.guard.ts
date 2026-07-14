import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SCOPES_KEY } from '../decorators/require-scopes.decorator';

/**
 * Roda depois do ApiKeyGuard (que já populou `request.apiKeyScopes`) e
 * bloqueia o acesso se a chave não tiver todos os escopos exigidos pela rota.
 * Rotas sem `@RequireScopes(...)` não são afetadas.
 */
@Injectable()
export class ScopesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(SCOPES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const granted: string[] = request.apiKeyScopes ?? [];
    const missing = required.filter((scope) => !granted.includes(scope));
    if (missing.length > 0) {
      throw new ForbiddenException(`API key sem permissão suficiente. Escopo(s) necessário(s): ${missing.join(', ')}`);
    }
    return true;
  }
}
