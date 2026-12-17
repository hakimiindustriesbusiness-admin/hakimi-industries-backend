import type { NextFunction, Request, Response } from 'express';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';

export function requireBootstrapEnabled(
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!env.ALLOW_BOOTSTRAP) {
    next(
      new AppError(
        'Bootstrap is disabled. Set ALLOW_BOOTSTRAP=true to enable one-time setup.',
        403,
        'BOOTSTRAP_DISABLED'
      )
    );
    return;
  }
  next();
}