import type { Response } from 'express';
import {
  AUTH_COOKIE_NAME,
  JWT_EXPIRY_SECONDS,
} from '../../shared/constants.js';
import { cookieSecure } from '../../config/env.js';

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: JWT_EXPIRY_SECONDS * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: 'lax',
    path: '/',
  });
}