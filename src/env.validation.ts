/**
 * Validação das variáveis de ambiente no boot. Preferível a descobrir em
 * produção — de forma silenciosa e confusa — que faltou configurar o segredo
 * de criptografia ou a string de conexão do banco.
 */
export interface EnvConfig {
  PORT?: string;
  DATABASE_URL: string;
  CREDENTIALS_ENCRYPTION_KEY: string;
  ADMIN_API_SECRET: string;
  CORS_ORIGIN?: string;
}

const REQUIRED_KEYS: (keyof EnvConfig)[] = ['DATABASE_URL', 'CREDENTIALS_ENCRYPTION_KEY', 'ADMIN_API_SECRET'];

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const missing = REQUIRED_KEYS.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(
      `Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}. Veja .env.example para os valores esperados.`,
    );
  }

  const encryptionKey = String(config.CREDENTIALS_ENCRYPTION_KEY).replace(/^base64:/, '');
  if (Buffer.from(encryptionKey, 'base64').length !== 32) {
    throw new Error(
      'CREDENTIALS_ENCRYPTION_KEY precisa decodificar para exatamente 32 bytes em base64 (AES-256). Gere uma nova com: openssl rand -base64 32',
    );
  }

  return config as unknown as EnvConfig;
}
