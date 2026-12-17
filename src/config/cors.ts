import { corsOrigins, isProduction } from './env.js';

/**
 * Allowed browser origins for CORS, cookies, and CSRF exemptions.
 * In development, any http(s) localhost / 127.0.0.1 port is allowed.
 */
export function isAllowedCorsOrigin(origin: string | undefined): boolean {
  if (!origin) {
    return true;
  }
  if (corsOrigins.includes(origin)) {
    return true;
  }
  if (!isProduction) {
    try {
      const url = new URL(origin);
      const isLocalHost =
        url.hostname === 'localhost' || url.hostname === '127.0.0.1';
      const isHttp = url.protocol === 'http:' || url.protocol === 'https:';
      if (isLocalHost && isHttp) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}