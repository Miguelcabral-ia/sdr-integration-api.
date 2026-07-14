import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiKeysService } from '../api-keys.service';
import { ApiKeyGuard } from './api-key.guard';

function buildContext(headers: Record<string, string>): ExecutionContext {
  const request: any = { headers, tenantId: undefined };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('ApiKeyGuard', () => {
  const apiKeysService = { resolveTenantId: jest.fn() } as unknown as ApiKeysService;

  function buildGuard(isPublic: boolean) {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(isPublic) } as unknown as Reflector;
    return new ApiKeyGuard(apiKeysService, reflector);
  }

  beforeEach(() => jest.clearAllMocks());

  it('libera rotas marcadas como @Public() sem checar a chave', async () => {
    const guard = buildGuard(true);
    const context = buildContext({});

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(apiKeysService.resolveTenantId).not.toHaveBeenCalled();
  });

  it('rejeita quando o header x-api-key está ausente', async () => {
    const guard = buildGuard(false);
    const context = buildContext({});

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejeita quando a chave não resolve a nenhum tenant', async () => {
    (apiKeysService.resolveTenantId as jest.Mock).mockResolvedValue(null);
    const guard = buildGuard(false);
    const context = buildContext({ 'x-api-key': 'sdr_live_invalida' });

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('anexa o tenantId e os escopos resolvidos à request quando a chave é válida', async () => {
    (apiKeysService.resolveTenantId as jest.Mock).mockResolvedValue({ tenantId: 'tenant-a', scopes: ['crm:read'] });
    const guard = buildGuard(false);
    const context = buildContext({ 'x-api-key': 'sdr_live_valida' });

    const request: any = context.switchToHttp().getRequest();
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.tenantId).toBe('tenant-a');
    expect(request.apiKeyScopes).toEqual(['crm:read']);
  });
});
