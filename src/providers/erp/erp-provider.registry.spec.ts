import { NotFoundException } from '@nestjs/common';
import { ErpProviderRegistry } from './erp-provider.registry';
import { ErpProvider } from './interfaces/erp-provider.interface';

function fakeProvider(name: string): ErpProvider {
  return {
    providerName: name,
    listProducts: jest.fn(),
    getProduct: jest.fn(),
    getCustomer: jest.fn(),
    createCustomer: jest.fn(),
    createOrder: jest.fn(),
    getOrder: jest.fn(),
  };
}

describe('ErpProviderRegistry', () => {
  it('resolve um provider registrado pelo nome', () => {
    const omie = fakeProvider('omie');
    const registry = new ErpProviderRegistry([omie, fakeProvider('bling')]);

    expect(registry.get('omie')).toBe(omie);
  });

  it('lista os nomes de todos os providers registrados', () => {
    const registry = new ErpProviderRegistry([fakeProvider('omie'), fakeProvider('bling')]);

    expect(registry.list()).toEqual(['omie', 'bling']);
  });

  it('lança NotFoundException para um provider desconhecido', () => {
    const registry = new ErpProviderRegistry([fakeProvider('omie')]);

    expect(() => registry.get('tiny')).toThrow(NotFoundException);
  });
});
