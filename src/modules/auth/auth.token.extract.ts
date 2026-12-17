import type { Request } from 'express';
import { isAllowedCorsOrigin } from '../../config/cors.js';
import { AUTH_COOKIE_NAME } from '../../shared/constants.js';

/**
 * HttpOnly cookie is accepted only from trusted frontend origins (CORS_ORIGINS).
 * Swagger/Postman on other origins must use `Authorization: Bearer <accessToken>`.
 */
function mayUseCookieAuth(req: Request): boolean {
  const origin = req.get('origin');
  if (!origin) {
    return false;
  }
  return isAllowedCorsOrigin(origin);
}

const PLACEHOLDER_TOKENS = new Set(['undefined', 'null', 'none', 'your-token-here']);

function isUsableJwt(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length < 20) return false;
  if (PLACEHOLDER_TOKENS.has(trimmed.toLowerCase())) return false;
  return true;
}

export function readAccessToken(req: Request): string | undefined {
  if (mayUseCookieAuth(req)) {
    const fromCookie = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
    if (isUsableJwt(fromCookie)) return fromCookie.trim();
  }

  const header = req.get('authorization');
  if (!header) return undefined;

  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match?.[1]) return undefined;
  const token = match[1].trim();
  return isUsableJwt(token) ? token : undefined;
}