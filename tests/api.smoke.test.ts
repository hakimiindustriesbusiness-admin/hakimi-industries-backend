import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { Role } from '../src/modules/roles/role.model.js';
import { User } from '../src/modules/users/user.model.js';
import { Session } from '../src/modules/auth/session.model.js';
import {
  createAdminUser,
  createTestRoles,
  loginAgent,
  withAuth,
  withBearer,
} from './helpers.js';

const app = createApp();
const ADMIN_EMAIL = 'admin@test.local';
const ADMIN_PASSWORD = 'Admin@123456';

describe('API smoke', () => {
  beforeAll(async () => {
    await connectDatabase(process.env.MONGODB_URI);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  afterEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Role.deleteMany({}),
      Session.deleteMany({}),
    ]);
  });

  beforeEach(async () => {
    const { admin } = await createTestRoles();
    await createAdminUser(ADMIN_EMAIL, ADMIN_PASSWORD, admin._id.toString());
  });

  it('rejects protected routes without accessToken', async () => {
    const roles = await request(app).get('/api/v1/roles');
    const users = await request(app).get('/api/v1/users');
    expect(roles.status).toBe(401);
    expect(users.status).toBe(401);
  });

  it('rejects placeholder Bearer token', async () => {
    const res = await request(app)
      .get('/api/v1/roles')
      .set('Authorization', 'Bearer undefined');
    expect(res.status).toBe(401);
  });

  it('rejects cookie auth from non-allowed origin without Bearer', async () => {
    const { cookies } = await loginAgent(app, ADMIN_EMAIL, ADMIN_PASSWORD);
    const res = await withAuth(request(app).get('/api/v1/roles'), cookies).set(
      'Origin',
      'https://untrusted.example.com'
    );
    expect(res.status).toBe(401);
  });

  it('accepts Bearer accessToken from login', async () => {
    const { accessToken } = await loginAgent(app, ADMIN_EMAIL, ADMIN_PASSWORD);
    expect(accessToken).toBeTruthy();
    const res = await withBearer(request(app).get('/api/v1/roles'), accessToken!);
    expect(res.status).toBe(200);
  });

  it('allows CORS preflight from localhost:3000', async () => {
    const res = await request(app)
      .options('/api/v1/auth/login')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('health reports database connected', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
  });

  it('admin login, list roles, create role with permissions, create user', async () => {
    const { cookies } = await loginAgent(app, ADMIN_EMAIL, ADMIN_PASSWORD);

    const listRes = await withAuth(request(app).get('/api/v1/roles'), cookies);
    expect(listRes.status).toBe(200);

    const createRoleRes = await withAuth(request(app).post('/api/v1/roles'), cookies).send({
      name: 'Content Editor',
      slug: 'content-editor',
      description: 'Edit site content',
      isAllModuleAccessible: false,
      permissions: [
        {
          module: 'content',
          read: true,
          write: true,
          view: true,
          delete: false,
          update: true,
        },
      ],
      isActive: true,
    });
    expect(createRoleRes.status).toBe(201);
    expect(createRoleRes.body.data.isAllModuleAccessible).toBe(false);
    expect(createRoleRes.body.data.permissions).toEqual([
      {
        module: 'content',
        read: true,
        write: true,
        view: true,
        delete: false,
        update: true,
      },
    ]);

    const roleId = createRoleRes.body.data._id as string;
    const userRes = await withAuth(request(app).post('/api/v1/users'), cookies).send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@test.local',
      roleId,
    });
    expect(userRes.status).toBe(201);
    expect(userRes.body.data.roleId).toBe(roleId);
  });

  it('uploads and deletes media (test storage stub)', async () => {
    const { accessToken } = await loginAgent(app, ADMIN_EMAIL, ADMIN_PASSWORD);
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const uploadRes = await withBearer(
      request(app).post('/api/v1/media/upload'),
      accessToken!
    )
      .field('module', 'users')
      .attach('file', pngBuffer, 'avatar.png');
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.module).toBe('users');
    expect(uploadRes.body.data.objectKey).toMatch(/^media\/users\/[^/]+\.(png|jpg|webp)$/);
    expect(uploadRes.body.data.objectURL).toContain('media/users/');

    const deleteRes = await withBearer(
      request(app).delete('/api/v1/media'),
      accessToken!
    ).send({ objectKey: uploadRes.body.data.objectKey });
    expect(deleteRes.status).toBe(200);
  });

  it('rejects media upload without module', async () => {
    const { accessToken } = await loginAgent(app, ADMIN_EMAIL, ADMIN_PASSWORD);
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const res = await withBearer(
      request(app).post('/api/v1/media/upload'),
      accessToken!
    ).attach('file', pngBuffer, 'avatar.png');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_MEDIA_MODULE');
  });

  it('allows cookie logout from trusted frontend origin without CSRF header', async () => {
    const { cookies } = await loginAgent(app, ADMIN_EMAIL, ADMIN_PASSWORD);
    const cookieHeader = Object.entries(cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', cookieHeader);
    expect(logout.status).toBe(200);
  });

  it('skips CSRF when Bearer token is sent with cookies', async () => {
    const { cookies, accessToken } = await loginAgent(app, ADMIN_EMAIL, ADMIN_PASSWORD);
    const cookieHeader = Object.entries(cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', cookieHeader)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(logout.status).toBe(200);
  });

  it('logout ends session', async () => {
    const { cookies } = await loginAgent(app, ADMIN_EMAIL, ADMIN_PASSWORD);
    const logout = await withAuth(request(app).post('/api/v1/auth/logout'), cookies);
    expect(logout.status).toBe(200);
    const me = await withAuth(request(app).get('/api/v1/auth/me'), cookies);
    expect(me.status).toBe(401);
  });
});