import { SetMetadata } from '@nestjs/common';
import { ApiScope } from '../scopes';

export const SCOPES_KEY = 'requiredScopes';

/** Declara os escopos que a API key precisa ter para acessar essa rota. */
export const RequireScopes = (...scopes: ApiScope[]) => SetMetadata(SCOPES_KEY, scopes);
