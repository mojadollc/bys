import {
  Injectable,
  NestMiddleware,
  BadRequestException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class IdempotencyMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const idempotencyKey = req.headers['x-idempotency-key'] as string;

    // Validate idempotency key format if provided
    if (idempotencyKey) {
      if (idempotencyKey.length > 128) {
        throw new BadRequestException('Idempotency key too long (max 128 chars)');
      }
      if (!/^[a-zA-Z0-9\-_:.]+$/.test(idempotencyKey)) {
        throw new BadRequestException('Idempotency key contains invalid characters');
      }
    }

    next();
  }
}
