import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiKey } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { generateApiKey, hashApiKey } from './api-key.util';
import { ApiKeyResponseDto, CreatedApiKeyResponseDto } from './dto/api-key-response.dto';
import { ALL_SCOPES, ApiScope } from './scopes';

export interface CreateApiKeyOptions {
  /** Escopos concedidos à chave. Se omitido, concede todos (compatibilidade/uso administrativo). */
  scopes?: ApiScope[];
  /**
   * Dias até a chave expirar. `undefined` usa o padrão (`API_KEY_DEFAULT_TTL_DAYS`,
   * 90 dias); `0` cria uma chave sem expiração — use com cautela.
   */
  expiresInDays?: number;
}

@Injectable()
export class ApiKeysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async create(tenantId: string, name: string, options: CreateApiKeyOptions = {}): Promise<CreatedApiKeyResponseDto> {
    const { plainKey, prefix } = generateApiKey();
    const scopes = options.scopes && options.scopes.length > 0 ? options.scopes : ALL_SCOPES;
    const expiresAt = this.computeExpiresAt(options.expiresInDays);

    const apiKey = await this.prisma.apiKey.create({
      data: { tenantId, name, prefix, hashedKey: hashApiKey(plainKey), scopes, expiresAt },
    });
    return { ...this.toResponseDto(apiKey), plainKey };
  }

  async listByTenant(tenantId: string): Promise<ApiKeyResponseDto[]> {
    const keys = await this.prisma.apiKey.findMany({ where: { tenantId }, orderBy: { createdAt: 'desc' } });
    return keys.map((k) => this.toResponseDto(k));
  }

  async revoke(id: string): Promise<void> {
    await this.getRecordOrThrow(id);
    await this.prisma.apiKey.update({ where: { id }, data: { revokedAt: new Date() } });
  }

  /**
   * Cria uma chave nova com os mesmos tenant/nome/escopos e agenda a
   * revogação da chave antiga para depois de uma janela de graça — dá tempo
   * do agente SDR trocar de chave sem sofrer um corte abrupto no meio do
   * caminho. Chame periodicamente (ex: a cada 90 dias) para rotação de rotina.
   */
  async rotate(id: string, graceHours = 24): Promise<CreatedApiKeyResponseDto> {
    const existing = await this.getRecordOrThrow(id);

    const replacement = await this.create(existing.tenantId, existing.name, {
      scopes: existing.scopes as ApiScope[],
    });

    const graceExpiry = new Date(Date.now() + graceHours * 60 * 60 * 1000);
    await this.prisma.apiKey.update({
      where: { id },
      data: { revokedAt: graceExpiry, rotatedToId: replacement.id },
    });

    return replacement;
  }

  /**
   * Usado pelo ApiKeyGuard em toda requisição autenticada. Retorna o tenant
   * dono da chave e seus escopos, ou null se a chave for inválida, expirada
   * ou já estiver dentro do período revogado.
   */
  async resolveTenantId(plainKey: string): Promise<{ tenantId: string; scopes: string[] } | null> {
    const record = await this.prisma.apiKey.findUnique({ where: { hashedKey: hashApiKey(plainKey) } });
    if (!record) {
      return null;
    }

    const now = new Date();
    if (record.revokedAt && record.revokedAt <= now) {
      return null;
    }
    if (record.expiresAt && record.expiresAt <= now) {
      return null;
    }

    this.prisma.apiKey
      .update({ where: { id: record.id }, data: { lastUsedAt: now } })
      .catch(() => undefined);

    return { tenantId: record.tenantId, scopes: record.scopes };
  }

  private computeExpiresAt(expiresInDays?: number): Date | null {
    if (expiresInDays === 0) {
      return null;
    }
    const days = expiresInDays ?? this.config.get<number>('API_KEY_DEFAULT_TTL_DAYS', 90);
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  private async getRecordOrThrow(id: string): Promise<ApiKey> {
    const existing = await this.prisma.apiKey.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`API key "${id}" não encontrada`);
    }
    return existing;
  }

  private toResponseDto(apiKey: ApiKey): ApiKeyResponseDto {
    return {
      id: apiKey.id,
      tenantId: apiKey.tenantId,
      name: apiKey.name,
      prefix: apiKey.prefix,
      scopes: apiKey.scopes,
      expiresAt: apiKey.expiresAt,
      revokedAt: apiKey.revokedAt,
      lastUsedAt: apiKey.lastUsedAt,
      createdAt: apiKey.createdAt,
    };
  }
}
