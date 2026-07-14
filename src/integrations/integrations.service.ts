import { Injectable, NotFoundException } from '@nestjs/common';
import { Integration, IntegrationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CredentialsCipherService } from './credentials-cipher.service';
import { IntegrationResponseDto } from './dto/integration-response.dto';
import { UpsertIntegrationDto } from './dto/upsert-integration.dto';

@Injectable()
export class IntegrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cipher: CredentialsCipherService,
  ) {}

  async upsert(tenantId: string, dto: UpsertIntegrationDto): Promise<IntegrationResponseDto> {
    const integration = await this.prisma.integration.upsert({
      where: { tenantId_type_provider: { tenantId, type: dto.type as IntegrationType, provider: dto.provider } },
      create: {
        tenantId,
        type: dto.type as IntegrationType,
        provider: dto.provider,
        credentials: this.cipher.encrypt(dto.credentials),
      },
      update: {
        credentials: this.cipher.encrypt(dto.credentials),
        active: true,
      },
    });
    return this.toResponseDto(integration);
  }

  async listByTenant(tenantId: string): Promise<IntegrationResponseDto[]> {
    const integrations = await this.prisma.integration.findMany({ where: { tenantId } });
    return integrations.map((i) => this.toResponseDto(i));
  }

  async deactivate(tenantId: string, type: IntegrationType, provider: string): Promise<void> {
    await this.getRecord(tenantId, type, provider);
    await this.prisma.integration.update({
      where: { tenantId_type_provider: { tenantId, type, provider } },
      data: { active: false },
    });
  }

  /** Usado pelos controllers de CRM/ERP para obter as credenciais decifradas antes de chamar o provider. */
  async getCredentials(tenantId: string, type: IntegrationType, provider: string): Promise<Record<string, string>> {
    const record = await this.getRecord(tenantId, type, provider);
    return this.cipher.decrypt(record.credentials as string);
  }

  private async getRecord(tenantId: string, type: IntegrationType, provider: string): Promise<Integration> {
    const record = await this.prisma.integration.findUnique({
      where: { tenantId_type_provider: { tenantId, type, provider } },
    });
    if (!record || !record.active) {
      throw new NotFoundException(
        `Nenhuma integração ${type}/${provider} ativa e configurada para o tenant "${tenantId}"`,
      );
    }
    return record;
  }

  private toResponseDto(integration: Integration): IntegrationResponseDto {
    return {
      id: integration.id,
      tenantId: integration.tenantId,
      type: integration.type,
      provider: integration.provider,
      active: integration.active,
      createdAt: integration.createdAt,
      updatedAt: integration.updatedAt,
    };
  }
}
