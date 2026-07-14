/** Credenciais de autenticação de um conector CRM (formato livre por provider: apiKey, accessToken, etc). */
export type CrmCredentials = Record<string, string>;

export interface CrmContact {
  /** Id do contato no sistema de origem (CRM) */
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  /** Payload original retornado pelo provider, para casos que exijam campos específicos */
  raw?: unknown;
}

export interface CrmDeal {
  id: string;
  title: string;
  value?: number;
  stage?: string;
  contactId?: string;
  raw?: unknown;
}

export interface CrmListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface CreateCrmContactInput {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
}

export type UpdateCrmContactInput = Partial<CreateCrmContactInput>;

export interface CreateCrmDealInput {
  title: string;
  value?: number;
  stage?: string;
  contactId?: string;
}

export type UpdateCrmDealInput = Partial<CreateCrmDealInput>;
