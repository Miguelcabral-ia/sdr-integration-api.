import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { ErpProvider } from '../../interfaces/erp-provider.interface';
import {
  CreateErpCustomerInput,
  CreateErpOrderInput,
  ErpCredentials,
  ErpCustomer,
  ErpListParams,
  ErpOrder,
  ErpProduct,
} from '../../interfaces/erp.types';

/**
 * Conector de exemplo para a Omie (API baseada em "call" com app_key/app_secret no corpo).
 * Credenciais esperadas: { appKey: string, appSecret: string }
 */
@Injectable()
export class OmieErpProvider implements ErpProvider {
  readonly providerName = 'omie';

  private readonly baseUrl = 'https://app.omie.com.br/api/v1';

  constructor(private readonly http: HttpService) {}

  private async call<T = any>(endpoint: string, method: string, credentials: ErpCredentials, param: Record<string, unknown>): Promise<T> {
    const { data } = await firstValueFrom(
      this.http.post(`${this.baseUrl}/${endpoint}/`, {
        call: method,
        app_key: credentials.appKey,
        app_secret: credentials.appSecret,
        param: [param],
      }),
    );
    return data;
  }

  async listProducts(credentials: ErpCredentials, params?: ErpListParams): Promise<ErpProduct[]> {
    const data = await this.call('geral/produtos', 'ListarProdutos', credentials, {
      pagina: params?.page ?? 1,
      registros_por_pagina: params?.limit ?? 20,
    });
    return (data.produto_servico_cadastro ?? []).map(this.toErpProduct);
  }

  async getProduct(credentials: ErpCredentials, id: string): Promise<ErpProduct> {
    const data = await this.call('geral/produtos', 'ConsultarProduto', credentials, { codigo_produto: id });
    return this.toErpProduct(data);
  }

  async getCustomer(credentials: ErpCredentials, id: string): Promise<ErpCustomer> {
    const data = await this.call('geral/clientes', 'ConsultarCliente', credentials, { codigo_cliente_omie: id });
    return this.toErpCustomer(data);
  }

  async createCustomer(credentials: ErpCredentials, input: CreateErpCustomerInput): Promise<ErpCustomer> {
    const data = await this.call('geral/clientes', 'IncluirCliente', credentials, {
      razao_social: input.name,
      cnpj_cpf: input.document,
      email: input.email,
    });
    return this.toErpCustomer(data);
  }

  async createOrder(credentials: ErpCredentials, input: CreateErpOrderInput): Promise<ErpOrder> {
    const data = await this.call('produtos/pedido', 'IncluirPedido', credentials, {
      cabecalho: { codigo_cliente: input.customerId },
      det: input.items.map((item) => ({
        produto: { codigo_produto: item.productId, quantidade: item.quantity, valor_unitario: item.unitPrice },
      })),
    });
    return this.toErpOrder(data, input);
  }

  async getOrder(credentials: ErpCredentials, id: string): Promise<ErpOrder> {
    const data = await this.call('produtos/pedido', 'ConsultarPedido', credentials, { codigo_pedido: id });
    return this.toErpOrder(data);
  }

  private toErpProduct(raw: any): ErpProduct {
    return {
      id: String(raw.codigo_produto),
      sku: raw.codigo ?? '',
      name: raw.descricao ?? '',
      price: Number(raw.valor_unitario ?? 0),
      stock: raw.estoque_atual !== undefined ? Number(raw.estoque_atual) : undefined,
      raw,
    };
  }

  private toErpCustomer(raw: any): ErpCustomer {
    return {
      id: String(raw.codigo_cliente_omie ?? raw.codigo_cliente_integracao),
      name: raw.razao_social ?? '',
      document: raw.cnpj_cpf,
      email: raw.email,
      raw,
    };
  }

  private toErpOrder(raw: any, fallbackInput?: CreateErpOrderInput): ErpOrder {
    return {
      id: String(raw.codigo_pedido ?? raw.numero_pedido ?? ''),
      customerId: String(raw.codigo_cliente ?? fallbackInput?.customerId ?? ''),
      items: fallbackInput?.items ?? [],
      status: raw.codigo_status_pedido,
      raw,
    };
  }
}
