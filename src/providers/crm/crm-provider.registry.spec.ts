import { NotFoundException } from '@nestjs/common';
import { CrmProviderRegistry } from './crm-provider.registry';
import { CrmProvider } from './interfaces/crm-provider.interface';

function fakeProvider(name: string): CrmProvider {
  return {
    providerName: name,
    listContacts: jest.fn(),
    getContact: jest.fn(),
    createContact: jest.fn(),
    updateContact: jest.fn(),
    listDeals: jest.fn(),
    getDeal: jest.fn(),
    createDeal: jest.fn(),
    updateDeal: jest.fn(),
  };
}

describe('CrmProviderRegistry', () => {
  it('resolve um provider registrado pelo nome', () => {
    const hubspot = fakeProvider('hubspot');
    const registry = new CrmProviderRegistry([hubspot, fakeProvider('pipedrive')]);

    expect(registry.get('hubspot')).toBe(hubspot);
  });

  it('lista os nomes de todos os providers registrados', () => {
    const registry = new CrmProviderRegistry([fakeProvider('hubspot'), fakeProvider('pipedrive')]);

    expect(registry.list()).toEqual(['hubspot', 'pipedrive']);
  });

  it('lança NotFoundException para um provider desconhecido', () => {
    const registry = new CrmProviderRegistry([fakeProvider('hubspot')]);

    expect(() => registry.get('salesforce')).toThrow(NotFoundException);
  });
});
