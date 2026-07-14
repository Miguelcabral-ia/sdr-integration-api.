import { Module } from '@nestjs/common';
import { ResilientHttpModule } from '../../common/http/resilient-http.module';
import { HubspotCrmProvider } from './connectors/hubspot/hubspot-crm.provider';
import { PipedriveCrmProvider } from './connectors/pipedrive/pipedrive-crm.provider';
import { CrmProviderRegistry } from './crm-provider.registry';
import { CRM_PROVIDERS } from './crm.tokens';
import { CrmProvider } from './interfaces/crm-provider.interface';

/**
 * Módulo de infraestrutura dos conectores CRM.
 *
 * Para adicionar um novo CRM:
 *   1. Crie a pasta `connectors/<nome>` com uma classe que implemente `CrmProvider`.
 *   2. Adicione a classe em `providers` abaixo.
 *   3. Inclua a classe no array retornado pela `useFactory` do token `CRM_PROVIDERS`.
 * Nenhum controller, service ou outro módulo precisa ser alterado.
 */
@Module({
  imports: [
    // Timeout curto + retry com backoff para GET/PUT/DELETE — uma chamada travada
    // ou uma falha passageira num CRM lento/instável não pode travar o agente SDR.
    ResilientHttpModule.register(),
  ],
  providers: [
    HubspotCrmProvider,
    PipedriveCrmProvider,
    {
      provide: CRM_PROVIDERS,
      useFactory: (...providers: CrmProvider[]) => providers,
      inject: [HubspotCrmProvider, PipedriveCrmProvider],
    },
    CrmProviderRegistry,
  ],
  exports: [CrmProviderRegistry],
})
export class CrmModule {}
