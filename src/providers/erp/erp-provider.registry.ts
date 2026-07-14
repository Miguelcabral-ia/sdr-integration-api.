import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ERP_PROVIDERS } from './erp.tokens';
import { ErpProvider } from './interfaces/erp-provider.interface';

/**
 * Resolve o ErpProvider correto pelo nome vindo da rota (ex: /erp/omie/...).
 * Único ponto que conhece a lista completa de conectores disponíveis.
 */
@Injectable()
export class ErpProviderRegistry {
  private readonly providersByName = new Map<string, ErpProvider>();

  constructor(@Inject(ERP_PROVIDERS) providers: ErpProvider[]) {
    for (const provider of providers) {
      this.providersByName.set(provider.providerName, provider);
    }
  }

  get(providerName: string): ErpProvider {
    const provider = this.providersByName.get(providerName);
    if (!provider) {
      throw new NotFoundException(
        `ERP provider "${providerName}" não encontrado. Providers disponíveis: ${this.list().join(', ')}`,
      );
    }
    return provider;
  }

  list(): string[] {
    return Array.from(this.providersByName.keys());
  }
}
