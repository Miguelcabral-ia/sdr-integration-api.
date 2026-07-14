import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ScopesGuard } from './scopes.guard';

function buildContext(apiKeyScopes: string[]): ExecutionContext {
  const request = { apiKeyScopes };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('ScopesGuard', () => {
  function buildGuard(required: string[] | undefined) {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(required) } as unknown as Reflector;
    return new ScopesGuard(reflector);
  }

  it('libera quando a rota não exige nenhum escopo', () => {
    const guard = buildGuard(undefined);
    expect(guard.canActivate(buildContext([]))).toBe(true);
  });

  it('libera quando a chave tem o escopo exigido', () => {
    const guard = buildGuard(['crm:read']);
    expect(guard.canActivate(buildContext(['crm:read', 'crm:write']))).toBe(true);
  });

  it('bloqueia com ForbiddenException quando falta o escopo exigido', () => {
    const guard = buildGuard(['crm:write']);
    expect(() => guard.canActivate(buildContext(['crm:read']))).toThrow(ForbiddenException);
  });
});
