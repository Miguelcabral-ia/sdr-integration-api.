/**
 * Permissões concedíveis a uma API key. Cada key carrega um subconjunto
 * destes escopos — uma chave comprometida do agente SDR, por exemplo, pode
 * ter apenas leitura de CRM/ERP, sem conseguir criar/alterar nada.
 */
export const API_SCOPES = {
  CRM_READ: 'crm:read',
  CRM_WRITE: 'crm:write',
  ERP_READ: 'erp:read',
  ERP_WRITE: 'erp:write',
  INTEGRATIONS_READ: 'integrations:read',
  INTEGRATIONS_WRITE: 'integrations:write',
} as const;

export type ApiScope = (typeof API_SCOPES)[keyof typeof API_SCOPES];

export const ALL_SCOPES: ApiScope[] = Object.values(API_SCOPES);

export function isValidScope(scope: string): scope is ApiScope {
  return (ALL_SCOPES as string[]).includes(scope);
}
