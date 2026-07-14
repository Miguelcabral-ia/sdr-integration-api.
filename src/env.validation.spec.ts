import { randomBytes } from 'crypto';
import { validateEnv } from './env.validation';

function validBaseConfig(): Record<string, unknown> {
  return {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    CREDENTIALS_ENCRYPTION_KEY: `base64:${randomBytes(32).toString('base64')}`,
    ADMIN_API_SECRET: 'segredo',
  };
}

describe('validateEnv', () => {
  it('aceita uma configuração válida', () => {
    expect(() => validateEnv(validBaseConfig())).not.toThrow();
  });

  it.each(['DATABASE_URL', 'CREDENTIALS_ENCRYPTION_KEY', 'ADMIN_API_SECRET'])(
    'lança erro quando %s está ausente',
    (key) => {
      const config = validBaseConfig();
      delete config[key];
      expect(() => validateEnv(config)).toThrow(/obrigatórias ausentes/);
    },
  );

  it('lança erro quando CREDENTIALS_ENCRYPTION_KEY não tem 32 bytes', () => {
    const config = validBaseConfig();
    config.CREDENTIALS_ENCRYPTION_KEY = 'base64:dGVzdGUtY3VydG8=';
    expect(() => validateEnv(config)).toThrow(/32 bytes/);
  });
});
