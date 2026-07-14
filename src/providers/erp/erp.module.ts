import { Module } from '@nestjs/common';
import { ResilientHttpModule } from '../../common/http/resilient-http.module';
import { BlingErpProvider } from './connectors/bling/bling-erp.provider';
import { OmieErpProvider } from './connectors/omie/omie-erp.provider';
import { ErpProviderRegistry } from './erp-provider.registry';
import { ERP_PROVIDERS } from './erp.tokens';
import { ErpProvider } from './interfaces/erp-provider.interface';

/**
 * Módulo de infraestrutura dos conectores ERP.
 *
 * Para adicionar um novo ERP:
 *   1. Crie a pasta `connectors/<nome>` com uma classe que implemente `ErpProvider`.
 *   2. Adicione a classe em `providers` abaixo.
 *   3. Inclua a classe no array retornado pela `useFactory` do token `ERP_PROVIDERS`.
 * Nenhum controller, service ou outro módulo precisa ser alterado.
 */
@Module({
  imports: [
    // Timeout curto + retry com backoff para GET/PUT/DELETE — uma chamada travada
    // ou uma falha passageira num ERP lento/instável não pode travar o agente SDR.
    ResilientHttpModule.register(),
  ],
  providers: [
    OmieErpProvider,
    BlingErpProvider,
    {
      provide: ERP_PROVIDERS,
      useFactory: (...providers: ErpProvider[]) => providers,
      inject: [OmieErpProvider, BlingErpProvider],
    },
    ErpProviderRegistry,
  ],
  exports: [ErpProviderRegistry],
})
export class ErpModule {}
