import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CRM_PROVIDERS } from './crm.tokens';
import { CrmProvider } from './interfaces/crm-provider.interface';

/**
 * Resolve o CrmProvider correto pelo nome vindo da rota (ex: /crm/hubspot/...).
 * É o único ponto que conhece a lista completa de conectores disponíveis;
 * controllers e services dependem apenas da interface CrmProvider.
 */
@Injectable()
export class CrmProviderRegistry {
  private readonly providersByName = new Map<string, CrmProvider>();

  constructor(@Inject(CRM_PROVIDERS) providers: CrmProvider[]) {
    for (const provider of providers) {
      this.providersByName.set(provider.providerName, provider);
    }
  }

  get(providerName: string): CrmProvider {
    const provider = this.providersByName.get(providerName);
    if (!provider) {
      throw new NotFoundException(
        `CRM provider "${providerName}" não encontrado. Providers disponíveis: ${this.list().join(', ')}`,
      );
    }
    return provider;
  }

  list(): string[] {
    return Array.from(this.providersByName.keys());
  }
}
