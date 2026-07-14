import { HttpModule, HttpService } from '@nestjs/axios';
import { DynamicModule, Module, OnModuleInit } from '@nestjs/common';
import axiosRetry from 'axios-retry';

/**
 * HttpModule com retry automático (backoff exponencial) para chamadas aos
 * conectores externos (CRM/ERP).
 *
 * Importante: só reenviamos métodos seguros/idempotentes (GET, HEAD, PUT,
 * DELETE) ou erros de rede/429 — nunca POST/PATCH. Reenviar um POST de
 * "criar contato" automaticamente poderia duplicar o registro no CRM do
 * cliente; essa proteção fica a cargo do `Idempotency-Key` na nossa própria
 * API, não de um retry cego na chamada de saída.
 */
@Module({})
export class ResilientHttpModule implements OnModuleInit {
  constructor(private readonly httpService: HttpService) {}

  static register(): DynamicModule {
    return {
      module: ResilientHttpModule,
      imports: [HttpModule.register({ timeout: 10_000, maxRedirects: 3 })],
      exports: [HttpModule],
    };
  }

  onModuleInit(): void {
    axiosRetry(this.httpService.axiosRef, {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => axiosRetry.isNetworkOrIdempotentRequestError(error) || error.response?.status === 429,
    });
  }
}
