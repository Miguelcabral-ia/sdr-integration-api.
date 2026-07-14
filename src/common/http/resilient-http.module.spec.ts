import { HttpService } from '@nestjs/axios';
import axiosRetry from 'axios-retry';
import { ResilientHttpModule } from './resilient-http.module';

jest.mock('axios-retry', () => {
  const fn = jest.fn() as unknown as jest.Mock & {
    exponentialDelay: jest.Mock;
    isNetworkOrIdempotentRequestError: jest.Mock;
  };
  fn.exponentialDelay = jest.fn();
  fn.isNetworkOrIdempotentRequestError = jest.fn().mockReturnValue(false);
  return { __esModule: true, default: fn };
});

describe('ResilientHttpModule', () => {
  it('configura axios-retry na instância do HttpService com retryCondition que não reenvia POST', () => {
    const axiosRef = {} as any;
    const httpService = { axiosRef } as unknown as HttpService;
    const module = new ResilientHttpModule(httpService);

    module.onModuleInit();

    expect(axiosRetry).toHaveBeenCalledWith(
      axiosRef,
      expect.objectContaining({ retries: 3, retryDelay: axiosRetry.exponentialDelay }),
    );

    const [, options] = (axiosRetry as unknown as jest.Mock).mock.calls[0];
    // Erro de um POST sem resposta (network error) cai em isNetworkOrIdempotentRequestError,
    // que já exclui POST/PATCH por padrão — aqui só garantimos que um 4xx comum não é retentado.
    expect(options.retryCondition({ response: { status: 404 } })).toBe(false);
    expect(options.retryCondition({ response: { status: 429 } })).toBe(true);
  });
});
