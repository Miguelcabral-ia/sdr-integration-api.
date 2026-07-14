import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { AxiosRequestConfig } from 'axios';
import { firstValueFrom } from 'rxjs';
import { CrmProvider } from '../../interfaces/crm-provider.interface';
import {
  CreateCrmContactInput,
  CreateCrmDealInput,
  CrmContact,
  CrmCredentials,
  CrmDeal,
  CrmListParams,
  UpdateCrmContactInput,
  UpdateCrmDealInput,
} from '../../interfaces/crm.types';

/**
 * Conector de exemplo para o HubSpot CRM (API v3).
 * Credenciais esperadas: { accessToken: string }
 */
@Injectable()
export class HubspotCrmProvider implements CrmProvider {
  readonly providerName = 'hubspot';

  private readonly baseUrl = 'https://api.hubapi.com';

  constructor(private readonly http: HttpService) {}

  private authConfig(credentials: CrmCredentials): AxiosRequestConfig {
    return { headers: { Authorization: `Bearer ${credentials.accessToken}` } };
  }

  async listContacts(credentials: CrmCredentials, params?: CrmListParams): Promise<CrmContact[]> {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/crm/v3/objects/contacts`, {
        ...this.authConfig(credentials),
        params: { limit: params?.limit ?? 20, after: params?.page },
      }),
    );
    return (data.results ?? []).map(this.toCrmContact);
  }

  async getContact(credentials: CrmCredentials, id: string): Promise<CrmContact> {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/crm/v3/objects/contacts/${id}`, this.authConfig(credentials)),
    );
    return this.toCrmContact(data);
  }

  async createContact(credentials: CrmCredentials, input: CreateCrmContactInput): Promise<CrmContact> {
    const { data } = await firstValueFrom(
      this.http.post(
        `${this.baseUrl}/crm/v3/objects/contacts`,
        {
          properties: {
            firstname: input.name,
            email: input.email,
            phone: input.phone,
            company: input.company,
          },
        },
        this.authConfig(credentials),
      ),
    );
    return this.toCrmContact(data);
  }

  async updateContact(credentials: CrmCredentials, id: string, input: UpdateCrmContactInput): Promise<CrmContact> {
    const { data } = await firstValueFrom(
      this.http.patch(
        `${this.baseUrl}/crm/v3/objects/contacts/${id}`,
        {
          properties: {
            firstname: input.name,
            email: input.email,
            phone: input.phone,
            company: input.company,
          },
        },
        this.authConfig(credentials),
      ),
    );
    return this.toCrmContact(data);
  }

  async listDeals(credentials: CrmCredentials, params?: CrmListParams): Promise<CrmDeal[]> {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/crm/v3/objects/deals`, {
        ...this.authConfig(credentials),
        params: { limit: params?.limit ?? 20, after: params?.page },
      }),
    );
    return (data.results ?? []).map(this.toCrmDeal);
  }

  async getDeal(credentials: CrmCredentials, id: string): Promise<CrmDeal> {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/crm/v3/objects/deals/${id}`, this.authConfig(credentials)),
    );
    return this.toCrmDeal(data);
  }

  async createDeal(credentials: CrmCredentials, input: CreateCrmDealInput): Promise<CrmDeal> {
    const { data } = await firstValueFrom(
      this.http.post(
        `${this.baseUrl}/crm/v3/objects/deals`,
        {
          properties: {
            dealname: input.title,
            amount: input.value,
            dealstage: input.stage,
          },
        },
        this.authConfig(credentials),
      ),
    );
    return this.toCrmDeal(data);
  }

  async updateDeal(credentials: CrmCredentials, id: string, input: UpdateCrmDealInput): Promise<CrmDeal> {
    const { data } = await firstValueFrom(
      this.http.patch(
        `${this.baseUrl}/crm/v3/objects/deals/${id}`,
        {
          properties: {
            dealname: input.title,
            amount: input.value,
            dealstage: input.stage,
          },
        },
        this.authConfig(credentials),
      ),
    );
    return this.toCrmDeal(data);
  }

  private toCrmContact(raw: any): CrmContact {
    return {
      id: raw.id,
      name: raw.properties?.firstname ?? raw.properties?.email ?? '',
      email: raw.properties?.email,
      phone: raw.properties?.phone,
      company: raw.properties?.company,
      raw,
    };
  }

  private toCrmDeal(raw: any): CrmDeal {
    return {
      id: raw.id,
      title: raw.properties?.dealname ?? '',
      value: raw.properties?.amount ? Number(raw.properties.amount) : undefined,
      stage: raw.properties?.dealstage,
      raw,
    };
  }
}
