import type { NextFunction, Request, Response } from 'express';
import { API_PREFIX } from '../constants.js';
import { env } from '../../config/env.js';
import { authenticate } from '../../modules/auth/auth.middleware.js';

const PUBLIC_PATHS = new Set([
  `${API_PREFIX}/health`,
  `${API_PREFIX}/auth/login`,
]);

export function getRequestPath(req: Request): string {
  const raw = (req.originalUrl ?? req.url).split('?')[0] ?? '';
  if (raw.length > 1 && raw.endsWith('/')) {
    return raw.slice(0, -1);
  }
  return raw;
}

function isApiRoute(path: string): boolean {
  return path === API_PREFIX || path.startsWith(`${API_PREFIX}/`);
}

function isPublicPath(path: string): boolean {
  if (PUBLIC_PATHS.has(path)) {
    return true;
  }
  if (path === `${API_PREFIX}/bootstrap` && env.ALLOW_BOOTSTRAP) {
    return true;
  }
  if (path === `${API_PREFIX}/public/categories` || path.startsWith(`${API_PREFIX}/public/categories/`)) {
    return true;
  }
  return false;
}

/** JWT verification for `/api/v1/*` except login, health, and optional bootstrap. */
export function apiAccessTokenGuard(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const path = getRequestPath(req);
  if (!isApiRoute(path)) {
    next();
    return;
  }
  if (isPublicPath(path)) {
    next();
    return;
  }
  void authenticate(req, res, next);
}