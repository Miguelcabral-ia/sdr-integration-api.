import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Marca uma rota como isenta do ApiKeyGuard global (ex: health check, docs). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
