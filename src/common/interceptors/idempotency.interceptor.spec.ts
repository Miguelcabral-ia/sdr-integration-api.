import { CallHandler, ExecutionContext } from '@nestjs/common';
import { firstValueFrom, of } from 'rxjs';
import { IdempotencyInterceptor } from './idempotency.interceptor';

function buildContext(headers: Record<string, string>, tenantId = 'tenant-a'): ExecutionContext {
  const request = { headers, tenantId };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('IdempotencyInterceptor', () => {
  const prisma = {
    idempotencyKey: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  } as any;

  let interceptor: IdempotencyInterceptor;

  beforeEach(() => {
    jest.clearAllMocks();
    interceptor = new IdempotencyInterceptor(prisma);
  });

  it('executa o handler normalmente quando não há header Idempotency-Key', async () => {
    const handler: CallHandler = { handle: () => of({ id: '1' }) };
    const context = buildContext({});

    const result$ = await interceptor.intercept(context, handler);

    expect(await firstValueFrom(result$)).toEqual({ id: '1' });
    expect(prisma.idempotencyKey.findUnique).not.toHaveBeenCalled();
  });

  it('devolve a resposta salva sem chamar o handler quando a chave já foi usada', async () => {
    prisma.idempotencyKey.findUnique.mockResolvedValue({ responseBody: { id: 'ja-criado' } });
    const handler: CallHandler = { handle: jest.fn(() => of({ id: 'novo' })) };
    const context = buildContext({ 'idempotency-key': 'abc' });

    const result$ = await interceptor.intercept(context, handler);

    expect(await firstValueFrom(result$)).toEqual({ id: 'ja-criado' });
    expect(handler.handle).not.toHaveBeenCalled();
  });

  it('executa o handler e persiste a resposta na primeira vez que vê a chave', async () => {
    prisma.idempotencyKey.findUnique.mockResolvedValue(null);
    prisma.idempotencyKey.create.mockResolvedValue({});
    const handler: CallHandler = { handle: () => of({ id: 'novo' }) };
    const context = buildContext({ 'idempotency-key': 'abc' });

    const result$ = await interceptor.intercept(context, handler);
    expect(await firstValueFrom(result$)).toEqual({ id: 'novo' });

    await Promise.resolve();
    expect(prisma.idempotencyKey.create).toHaveBeenCalledWith({
      data: { tenantId: 'tenant-a', key: 'abc', statusCode: 201, responseBody: { id: 'novo' } },
    });
  });
});
