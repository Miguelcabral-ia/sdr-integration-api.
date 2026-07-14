import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { AxiosRequestConfig } from 'axios';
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
 * Conector de exemplo para o Bling (API v3, OAuth2 Bearer token).
 * Credenciais esperadas: { accessToken: string }
 */
@Injectable()
export class BlingErpProvider implements ErpProvider {
  readonly providerName = 'bling';

  private readonly baseUrl = 'https://api.bling.com.br/Api/v3';

  constructor(private readonly http: HttpService) {}

  private authConfig(credentials: ErpCredentials): AxiosRequestConfig {
    return { headers: { Authorization: `Bearer ${credentials.accessToken}` } };
  }

  async listProducts(credentials: ErpCredentials, params?: ErpListParams): Promise<ErpProduct[]> {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/produtos`, {
        ...this.authConfig(credentials),
        params: { pagina: params?.page ?? 1, limite: params?.limit ?? 20 },
      }),
    );
    return (data.data ?? []).map(this.toErpProduct);
  }

  async getProduct(credentials: ErpCredentials, id: string): Promise<ErpProduct> {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/produtos/${id}`, this.authConfig(credentials)),
    );
    return this.toErpProduct(data.data);
  }

  async getCustomer(credentials: ErpCredentials, id: string): Promise<ErpCustomer> {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/contatos/${id}`, this.authConfig(credentials)),
    );
    return this.toErpCustomer(data.data);
  }

  async createCustomer(credentials: ErpCredentials, input: CreateErpCustomerInput): Promise<ErpCustomer> {
    const { data } = await firstValueFrom(
      this.http.post(
        `${this.baseUrl}/contatos`,
        { nome: input.name, numeroDocumento: input.document, email: input.email },
        this.authConfig(credentials),
      ),
    );
    return this.toErpCustomer(data.data);
  }

  async createOrder(credentials: ErpCredentials, input: CreateErpOrderInput): Promise<ErpOrder> {
    const { data } = await firstValueFrom(
      this.http.post(
        `${this.baseUrl}/pedidos/vendas`,
        {
          contato: { id: input.customerId },
          itens: input.items.map((item) => ({
            produto: { id: item.productId },
            quantidade: item.quantity,
            valor: item.unitPrice,
          })),
        },
        this.authConfig(credentials),
      ),
    );
    return this.toErpOrder(data.data, input);
  }

  async getOrder(credentials: ErpCredentials, id: string): Promise<ErpOrder> {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/pedidos/vendas/${id}`, this.authConfig(credentials)),
    );
    return this.toErpOrder(data.data);
  }

  private toErpProduct(raw: any): ErpProduct {
    return {
      id: String(raw.id),
      sku: raw.codigo ?? '',
      name: raw.nome ?? '',
      price: Number(raw.preco ?? 0),
      stock: raw.estoque?.saldoVirtualTotal,
      raw,
    };
  }

  private toErpCustomer(raw: any): ErpCustomer {
    return {
      id: String(raw.id),
      name: raw.nome ?? '',
      document: raw.numeroDocumento,
      email: raw.email,
      raw,
    };
  }

  private toErpOrder(raw: any, fallbackInput?: CreateErpOrderInput): ErpOrder {
    return {
      id: String(raw.id ?? ''),
      customerId: String(raw.contato?.id ?? fallbackInput?.customerId ?? ''),
      items: fallbackInput?.items ?? [],
      total: raw.total,
      status: raw.situacao?.valor,
      raw,
    };
  }
}
