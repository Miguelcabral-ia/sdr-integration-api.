import { NotFoundException } from '@nestjs/common';
import { CredentialsCipherService } from './credentials-cipher.service';
import { IntegrationsService } from './integrations.service';

describe('IntegrationsService', () => {
  const cipher = {
    encrypt: jest.fn((payload: Record<string, string>) => `enc(${JSON.stringify(payload)})`),
    decrypt: jest.fn((ciphertext: string) => JSON.parse(ciphertext.slice(4, -1))),
  } as unknown as CredentialsCipherService;

  const prisma = {
    integration: {
      upsert: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn(),
    },
  } as any;

  let service: IntegrationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new IntegrationsService(prisma, cipher);
  });

  it('criptografa as credenciais antes de salvar no upsert', async () => {
    prisma.integration.upsert.mockResolvedValue({
      id: '1',
      tenantId: 'tenant-a',
      type: 'CRM',
      provider: 'hubspot',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await service.upsert('tenant-a', { type: 'CRM', provider: 'hubspot', credentials: { accessToken: 'xyz' } });

    expect(cipher.encrypt).toHaveBeenCalledWith({ accessToken: 'xyz' });
    const [[callArgs]] = prisma.integration.upsert.mock.calls;
    expect(callArgs.create.credentials).toContain('enc(');
  });

  it('getCredentials lança NotFoundException quando não há integração ativa', async () => {
    prisma.integration.findUnique.mockResolvedValue(null);

    await expect(service.getCredentials('tenant-a', 'CRM', 'hubspot')).rejects.toThrow(NotFoundException);
  });

  it('getCredentials lança NotFoundException quando a integração está desativada', async () => {
    prisma.integration.findUnique.mockResolvedValue({ active: false, credentials: 'enc({})' });

    await expect(service.getCredentials('tenant-a', 'CRM', 'hubspot')).rejects.toThrow(NotFoundException);
  });

  it('getCredentials decifra as credenciais de uma integração ativa', async () => {
    prisma.integration.findUnique.mockResolvedValue({
      active: true,
      credentials: 'enc({"accessToken":"xyz"})',
    });

    const credentials = await service.getCredentials('tenant-a', 'CRM', 'hubspot');

    expect(credentials).toEqual({ accessToken: 'xyz' });
  });
});
