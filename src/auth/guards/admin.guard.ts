import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Protege os endpoints de emissão/revogação de API keys. Como esses endpoints
 * são o próprio mecanismo de bootstrap da autenticação (não existe API key
 * antes da primeira ser criada), usam um segredo de administração separado
 * em vez de exigir uma API key de tenant.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const adminSecret = this.config.get<string>('ADMIN_API_SECRET');
    if (!adminSecret) {
      throw new UnauthorizedException('ADMIN_API_SECRET não configurado no servidor');
    }

    const request = context.switchToHttp().getRequest();
    const provided = request.headers['x-admin-secret'];
    if (provided !== adminSecret) {
      throw new UnauthorizedException('Header "x-admin-secret" inválido');
    }
    return true;
  }
}
