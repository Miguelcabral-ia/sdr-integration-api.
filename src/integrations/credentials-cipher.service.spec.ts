import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { CredentialsCipherService } from './credentials-cipher.service';

function buildService(): CredentialsCipherService {
  const key = randomBytes(32).toString('base64');
  const config = { get: () => `base64:${key}` } as unknown as ConfigService;
  return new CredentialsCipherService(config);
}

describe('CredentialsCipherService', () => {
  it('descriptografa exatamente o que foi criptografado', () => {
    const cipher = buildService();
    const payload = { accessToken: 'super-secreto', extra: '123' };

    const ciphertext = cipher.encrypt(payload);
    expect(ciphertext).not.toContain('super-secreto');

    expect(cipher.decrypt(ciphertext)).toEqual(payload);
  });

  it('gera ciphertexts diferentes para o mesmo payload (IV aleatório)', () => {
    const cipher = buildService();
    const payload = { apiToken: 'abc' };

    const first = cipher.encrypt(payload);
    const second = cipher.encrypt(payload);

    expect(first).not.toEqual(second);
  });

  it('falha ao decifrar com uma chave diferente da usada para criptografar', () => {
    const cipherA = buildService();
    const cipherB = buildService();

    const ciphertext = cipherA.encrypt({ token: 'x' });

    expect(() => cipherB.decrypt(ciphertext)).toThrow();
  });
});
