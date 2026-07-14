import {
  CreateErpCustomerInput,
  CreateErpOrderInput,
  ErpCredentials,
  ErpCustomer,
  ErpListParams,
  ErpOrder,
  ErpProduct,
} from './erp.types';

/**
 * Contrato que todo conector de ERP (Omie, Bling, Tiny, etc.) deve implementar.
 *
 * Assim como o CrmProvider, é um serviço sem estado por tenant: as credenciais
 * são passadas em cada chamada. Para adicionar um novo ERP, implemente esta
 * interface e registre-a em `erp.module.ts`.
 */
export interface ErpProvider {
  /** Identificador único do provider, ex: "omie". Usado nas rotas /erp/:provider/... */
  readonly providerName: string;

  listProducts(credentials: ErpCredentials, params?: ErpListParams): Promise<ErpProduct[]>;
  getProduct(credentials: ErpCredentials, id: string): Promise<ErpProduct>;

  getCustomer(credentials: ErpCredentials, id: string): Promise<ErpCustomer>;
  createCustomer(credentials: ErpCredentials, input: CreateErpCustomerInput): Promise<ErpCustomer>;

  createOrder(credentials: ErpCredentials, input: CreateErpOrderInput): Promise<ErpOrder>;
  getOrder(credentials: ErpCredentials, id: string): Promise<ErpOrder>;
}
