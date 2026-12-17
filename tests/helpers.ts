import request from 'supertest';
import type { Application } from 'express';
import { Role } from '../src/modules/roles/role.model.js';
import { User } from '../src/modules/users/user.model.js';
import { passwordService } from '../src/modules/auth/password.service.js';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
} from '../src/shared/constants.js';

/** In-memory test DB fixtures only (not used at runtime). */
export async function createTestRoles() {
  const admin = await Role.create({
    name: 'Admin',
    slug: 'admin',
    isAllModuleAccessible: true,
    permissions: null,
    isActive: true,
  });
  const staff = await Role.create({
    name: 'Staff',
    slug: 'staff',
    isAllModuleAccessible: false,
    permissions: [
      {
        module: 'users',
        read: true,
        write: false,
        view: true,
        delete: false,
        update: false,
      },
    ],
    isActive: true,
  });
  return { admin, staff };
}

export async function createAdminUser(email: string, password: string, roleId: string) {
  const hash = await passwordService.hash(password);
  return User.create({
    firstName: 'Test',
    lastName: 'Admin',
    email: email.toLowerCase(),
    roleId,
    password: hash,
    isTemporaryPassword: false,
    passwordExpiresAt: null,
    isActive: true,
  });
}

export function parseCookies(setCookie: string[] | undefined): Record<string, string> {
  const jar: Record<string, string> = {};
  if (!setCookie) return jar;
  for (const raw of setCookie) {
    const part = raw.split(';')[0] ?? '';
    const idx = part.indexOf('=');
    if (idx > 0) {
      jar[part.slice(0, idx)] = part.slice(idx + 1);
    }
  }
  return jar;
}

export async function loginAgent(
  app: Application,
  email: string,
  password: string
) {
  const res = await request(app)
    .post('/api/v1/auth/login')
    .set('Origin', 'http://localhost:5173')
    .send({ email, password });

  const raw = res.headers['set-cookie'];
  const cookieList = Array.isArray(raw) ? raw : raw !== undefined ? [String(raw)] : undefined;
  const cookies = parseCookies(cookieList);
  const accessToken = res.body?.data?.accessToken as string | undefined;
  return { res, cookies, accessToken };
}

export function withBearer(req: request.Test, accessToken: string): request.Test {
  return req.set('Authorization', `Bearer ${accessToken}`).set('Origin', 'http://localhost:5173');
}

export function withAuth(
  req: request.Test,
  cookies: Record<string, string>
): request.Test {
  const cookieHeader = Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
  return req
    .set('Cookie', cookieHeader)
    .set('Origin', 'http://localhost:5173')
    .set(CSRF_HEADER_NAME, cookies[CSRF_COOKIE_NAME] ?? '');
}

export { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME };