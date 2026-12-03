import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { v4 } from 'uuid';
@Injectable()
export class TraceMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const traceId = (req.headers['x-trace-id'] as string | undefined) || v4();

    req.headers['x-trace-id'] = traceId;
    res.setHeader('X-Trace-Id', traceId);
    console.log(
      `[GATEWAY] 🚀 [Trace: ${traceId}] Входящий запрос ${req.method} ${req.url}`,
    );
    next();
  }
}
