import type { NextFunction, Request, Response } from 'express';
import { randomBytes, timingSafeEqual } from 'crypto';
import {
  API_PREFIX,
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
} from '../constants.js';
import { getRequestPath } from './apiAccessToken.middleware.js';
import { AppError } from '../errors/AppError.js';
import { isAllowedCorsOrigin } from '../../config/cors.js';
import { cookieSecure } from '../../config/env.js';

const CSRF_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF for cookie sessions on untrusted clients: double-submit cookie + header.
 * Exempt: Bearer auth, SPA origins in CORS_ORIGINS, and Swagger UI (/api-docs referer).
 */
export function issueCsrfToken(res: Response): string {
  const token = randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: CSRF_COOKIE_MAX_AGE_MS,
  });
  return token;
}

function validateOrigin(req: Request): void {
  const origin = req.get('origin');
  const referer = req.get('referer');
  if (!origin && !referer) {
    throw new AppError(
      'Missing Origin or Referer header.',
      403,
      'CSRF_ORIGIN_MISSING'
    );
  }
}

function requestUsesBearerAuth(req: Request): boolean {
  const header = req.get('authorization');
  if (!header) return false;
  const match = /^Bearer\s+(\S+)/i.exec(header.trim());
  return Boolean(match?.[1]);
}

function requestClientOrigin(req: Request): string | undefined {
  const origin = req.get('origin');
  if (origin) return origin;
  const referer = req.get('referer');
  if (!referer) return undefined;
  try {
    return new URL(referer).origin;
  } catch {
    return undefined;
  }
}

/** Cookie mutations without CSRF header when CORS already restricts the SPA origin, or from Swagger UI. */
function isCsrfExemptClient(req: Request): boolean {
  if (requestUsesBearerAuth(req)) {
    return true;
  }
  const clientOrigin = requestClientOrigin(req);
  if (clientOrigin && isAllowedCorsOrigin(clientOrigin)) {
    return true;
  }
  const referer = req.get('referer') ?? '';
  if (referer.includes('/api-docs')) {
    return true;
  }
  return false;
}

function validateCsrfToken(req: Request): void {
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.get(CSRF_HEADER_NAME);
  if (!cookieToken || !headerToken) {
    throw new AppError('Invalid CSRF token.', 403, 'CSRF_INVALID');
  }
  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(headerToken, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new AppError('Invalid CSRF token.', 403, 'CSRF_INVALID');
  }
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const path = getRequestPath(req);
  if (path === `${API_PREFIX}/auth/login`) {
    next();
    return;
  }

  if (!req.cookies?.[AUTH_COOKIE_NAME]) {
    next();
    return;
  }

  if (isCsrfExemptClient(req)) {
    next();
    return;
  }

  try {
    validateOrigin(req);
    validateCsrfToken(req);
    next();
  } catch (err) {
    next(err);
  }
}