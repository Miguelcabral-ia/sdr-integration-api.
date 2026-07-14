import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';

/**
 * Garante que toda requisição tenha um id de correlação (aceita um vindo do
 * chamador em `x-request-id`, ou gera um novo). O mesmo id volta no header
 * da resposta e em todo log/erro dessa requisição, para o time do agente SDR
 * conseguir apontar exatamente qual chamada deu problema.
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const incoming = req.headers['x-request-id'];
    const requestId = typeof incoming === 'string' && incoming.length > 0 ? incoming : randomUUID();
    (req as Request & { requestId: string }).requestId = requestId;
    res.setHeader('x-request-id', requestId);
    next();
  }
}
