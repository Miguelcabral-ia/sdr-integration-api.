import { createHash, randomBytes } from 'crypto';

const KEY_PREFIX = 'sdr_live_';

/** Gera uma nova API key em texto puro. Só existe em memória neste momento — nunca é persistida. */
export function generateApiKey(): { plainKey: string; prefix: string } {
  const plainKey = `${KEY_PREFIX}${randomBytes(24).toString('hex')}`;
  return { plainKey, prefix: plainKey.slice(0, KEY_PREFIX.length + 8) };
}

/** Hash determinístico (SHA-256) usado para procurar/comparar a chave sem guardar o valor em texto puro. */
export function hashApiKey(plainKey: string): string {
  return createHash('sha256').update(plainKey).digest('hex');
}
