import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';
import { ApiKeysService } from './api-keys.service';
import { hashApiKey } from './api-key.util';
import { ALL_SCOPES, API_SCOPES } from './scopes';

describe('ApiKeysService', () => {
  const prisma = {
    apiKey: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  } as any;
  const config = { get: (_key: string, fallback?: unknown) => fallback } as unknown as ConfigService;

  let service: ApiKeysService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ApiKeysService(prisma, config);
  });

  it('cria uma chave com todos os escopos por padrão e expiração em 90 dias', async () => {
    prisma.apiKey.create.mockImplementation(({ data }: any) => ({
      id: 'key-1',
      tenantId: data.tenantId,
      name: data.name,
      prefix: data.prefix,
      hashedKey: data.hashedKey,
      scopes: data.scopes,
      expiresAt: data.expiresAt,
      revokedAt: null,
      lastUsedAt: null,
      createdAt: new Date(),
    }));

    const result = await service.create('tenant-a', 'Agente SDR');

    expect(result.plainKey).toMatch(/^sdr_live_[a-f0-9]{48}$/);
    expect(result.tenantId).toBe('tenant-a');
    expect(result.scopes).toEqual(ALL_SCOPES);
    expect(result.expiresAt).toBeInstanceOf(Date);
    // o hash persistido deve corresponder ao valor em texto puro retornado
    const [[createArgs]] = prisma.apiKey.create.mock.calls;
    expect(createArgs.data.hashedKey).toBe(hashApiKey(result.plainKey));
  });

  it('cria uma chave com escopos restritos quando informados', async () => {
    prisma.apiKey.create.mockImplementation(({ data }: any) => ({ id: 'key-1', ...data }));

    const result = await service.create('tenant-a', 'Somente leitura', { scopes: [API_SCOPES.CRM_READ] });

    expect(result.scopes).toEqual([API_SCOPES.CRM_READ]);
  });

  it('cria uma chave sem expiração quando expiresInDays=0', async () => {
    prisma.apiKey.create.mockImplementation(({ data }: any) => ({ id: 'key-1', ...data }));

    const result = await service.create('tenant-a', 'Sem expiração', { expiresInDays: 0 });

    expect(result.expiresAt).toBeNull();
  });

  it('resolveTenantId retorna tenant e escopos de uma chave válida', async () => {
    prisma.apiKey.findUnique.mockResolvedValue({
      id: 'key-1',
      tenantId: 'tenant-a',
      scopes: [API_SCOPES.CRM_READ],
      revokedAt: null,
      expiresAt: null,
    });
    prisma.apiKey.update.mockResolvedValue({});

    const resolved = await service.resolveTenantId('sdr_live_qualquercoisa');

    expect(resolved).toEqual({ tenantId: 'tenant-a', scopes: [API_SCOPES.CRM_READ] });
  });

  it('resolveTenantId retorna null para chave inexistente', async () => {
    prisma.apiKey.findUnique.mockResolvedValue(null);

    expect(await service.resolveTenantId('sdr_live_invalida')).toBeNull();
  });

  it('resolveTenantId retorna null para chave revogada', async () => {
    prisma.apiKey.findUnique.mockResolvedValue({
      id: 'key-1',
      tenantId: 'tenant-a',
      scopes: ALL_SCOPES,
      revokedAt: new Date(Date.now() - 1000),
      expiresAt: null,
    });

    expect(await service.resolveTenantId('sdr_live_revogada')).toBeNull();
  });

  it('resolveTenantId retorna null para chave expirada', async () => {
    prisma.apiKey.findUnique.mockResolvedValue({
      id: 'key-1',
      tenantId: 'tenant-a',
      scopes: ALL_SCOPES,
      revokedAt: null,
      expiresAt: new Date(Date.now() - 1000),
    });

    expect(await service.resolveTenantId('sdr_live_expirada')).toBeNull();
  });

  it('resolveTenantId aceita uma revogação agendada para o futuro (janela de graça da rotação)', async () => {
    prisma.apiKey.findUnique.mockResolvedValue({
      id: 'key-1',
      tenantId: 'tenant-a',
      scopes: ALL_SCOPES,
      revokedAt: new Date(Date.now() + 60_000),
      expiresAt: null,
    });
    prisma.apiKey.update.mockResolvedValue({});

    expect(await service.resolveTenantId('sdr_live_em_graca')).toEqual({ tenantId: 'tenant-a', scopes: ALL_SCOPES });
  });

  it('revoke lança NotFoundException para uma chave inexistente', async () => {
    prisma.apiKey.findUnique.mockResolvedValue(null);

    await expect(service.revoke('nao-existe')).rejects.toThrow(NotFoundException);
  });

  it('rotate cria uma chave nova com os mesmos escopos e agenda a revogação da antiga', async () => {
    prisma.apiKey.findUnique.mockResolvedValue({
      id: 'key-1',
      tenantId: 'tenant-a',
      name: 'Agente SDR',
      scopes: [API_SCOPES.CRM_READ],
    });
    prisma.apiKey.create.mockImplementation(({ data }: any) => ({ id: 'key-2', ...data }));
    prisma.apiKey.update.mockResolvedValue({});

    const result = await service.rotate('key-1', 24);

    expect(result.tenantId).toBe('tenant-a');
    expect(result.scopes).toEqual([API_SCOPES.CRM_READ]);
    const updateCall = prisma.apiKey.update.mock.calls.find((call: any) => call[0].where.id === 'key-1');
    expect(updateCall[0].data.rotatedToId).toBe('key-2');
    expect(updateCall[0].data.revokedAt).toBeInstanceOf(Date);
    expect(updateCall[0].data.revokedAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('rotate lança NotFoundException para uma chave inexistente', async () => {
    prisma.apiKey.findUnique.mockResolvedValue(null);

    await expect(service.rotate('nao-existe')).rejects.toThrow(NotFoundException);
  });
});
