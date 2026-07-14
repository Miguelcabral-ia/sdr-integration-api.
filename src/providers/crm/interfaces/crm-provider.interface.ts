import {
  CreateCrmContactInput,
  CreateCrmDealInput,
  CrmContact,
  CrmCredentials,
  CrmDeal,
  CrmListParams,
  UpdateCrmContactInput,
  UpdateCrmDealInput,
} from './crm.types';

/**
 * Contrato que todo conector de CRM (HubSpot, Pipedrive, RD Station, etc.) deve implementar.
 *
 * Os providers são serviços sem estado por tenant: as credenciais chegam em cada
 * chamada (resolvidas a partir do tenant que está fazendo a requisição), o que
 * permite reaproveitar a mesma instância do conector entre múltiplos clientes.
 *
 * Para adicionar um novo CRM, basta implementar esta interface e registrá-la em
 * `crm.module.ts` — nenhum outro módulo precisa ser alterado.
 */
export interface CrmProvider {
  /** Identificador único do provider, ex: "hubspot". Usado nas rotas /crm/:provider/... */
  readonly providerName: string;

  listContacts(credentials: CrmCredentials, params?: CrmListParams): Promise<CrmContact[]>;
  getContact(credentials: CrmCredentials, id: string): Promise<CrmContact>;
  createContact(credentials: CrmCredentials, input: CreateCrmContactInput): Promise<CrmContact>;
  updateContact(credentials: CrmCredentials, id: string, input: UpdateCrmContactInput): Promise<CrmContact>;

  listDeals(credentials: CrmCredentials, params?: CrmListParams): Promise<CrmDeal[]>;
  getDeal(credentials: CrmCredentials, id: string): Promise<CrmDeal>;
  createDeal(credentials: CrmCredentials, input: CreateCrmDealInput): Promise<CrmDeal>;
  updateDeal(credentials: CrmCredentials, id: string, input: UpdateCrmDealInput): Promise<CrmDeal>;
}
