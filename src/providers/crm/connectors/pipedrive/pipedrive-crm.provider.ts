import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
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
 * Conector de exemplo para o Pipedrive CRM.
 * Credenciais esperadas: { apiToken: string }
 */
@Injectable()
export class PipedriveCrmProvider implements CrmProvider {
  readonly providerName = 'pipedrive';

  private readonly baseUrl = 'https://api.pipedrive.com/v1';

  constructor(private readonly http: HttpService) {}

  private authParams(credentials: CrmCredentials, extra: Record<string, unknown> = {}) {
    return { params: { api_token: credentials.apiToken, ...extra } };
  }

  async listContacts(credentials: CrmCredentials, params?: CrmListParams): Promise<CrmContact[]> {
    const { data } = await firstValueFrom(
      this.http.get(
        `${this.baseUrl}/persons`,
        this.authParams(credentials, { start: params?.page ?? 0, limit: params?.limit ?? 20 }),
      ),
    );
    return (data.data ?? []).map(this.toCrmContact);
  }

  async getContact(credentials: CrmCredentials, id: string): Promise<CrmContact> {
    const { data } = await firstValueFrom(this.http.get(`${this.baseUrl}/persons/${id}`, this.authParams(credentials)));
    return this.toCrmContact(data.data);
  }

  async createContact(credentials: CrmCredentials, input: CreateCrmContactInput): Promise<CrmContact> {
    const { data } = await firstValueFrom(
      this.http.post(
        `${this.baseUrl}/persons`,
        { name: input.name, email: input.email ? [input.email] : undefined, phone: input.phone ? [input.phone] : undefined, org_name: input.company },
        this.authParams(credentials),
      ),
    );
    return this.toCrmContact(data.data);
  }

  async updateContact(credentials: CrmCredentials, id: string, input: UpdateCrmContactInput): Promise<CrmContact> {
    const { data } = await firstValueFrom(
      this.http.put(
        `${this.baseUrl}/persons/${id}`,
        { name: input.name, email: input.email ? [input.email] : undefined, phone: input.phone ? [input.phone] : undefined, org_name: input.company },
        this.authParams(credentials),
      ),
    );
    return this.toCrmContact(data.data);
  }

  async listDeals(credentials: CrmCredentials, params?: CrmListParams): Promise<CrmDeal[]> {
    const { data } = await firstValueFrom(
      this.http.get(
        `${this.baseUrl}/deals`,
        this.authParams(credentials, { start: params?.page ?? 0, limit: params?.limit ?? 20 }),
      ),
    );
    return (data.data ?? []).map(this.toCrmDeal);
  }

  async getDeal(credentials: CrmCredentials, id: string): Promise<CrmDeal> {
    const { data } = await firstValueFrom(this.http.get(`${this.baseUrl}/deals/${id}`, this.authParams(credentials)));
    return this.toCrmDeal(data.data);
  }

  async createDeal(credentials: CrmCredentials, input: CreateCrmDealInput): Promise<CrmDeal> {
    const { data } = await firstValueFrom(
      this.http.post(
        `${this.baseUrl}/deals`,
        { title: input.title, value: input.value, stage_id: input.stage, person_id: input.contactId },
        this.authParams(credentials),
      ),
    );
    return this.toCrmDeal(data.data);
  }

  async updateDeal(credentials: CrmCredentials, id: string, input: UpdateCrmDealInput): Promise<CrmDeal> {
    const { data } = await firstValueFrom(
      this.http.put(
        `${this.baseUrl}/deals/${id}`,
        { title: input.title, value: input.value, stage_id: input.stage, person_id: input.contactId },
        this.authParams(credentials),
      ),
    );
    return this.toCrmDeal(data.data);
  }

  private toCrmContact(raw: any): CrmContact {
    return {
      id: String(raw.id),
      name: raw.name,
      email: raw.email?.[0]?.value,
      phone: raw.phone?.[0]?.value,
      company: raw.org_name,
      raw,
    };
  }

  private toCrmDeal(raw: any): CrmDeal {
    return {
      id: String(raw.id),
      title: raw.title,
      value: raw.value,
      stage: raw.stage_id ? String(raw.stage_id) : undefined,
      contactId: raw.person_id?.value ? String(raw.person_id.value) : undefined,
      raw,
    };
  }
}
