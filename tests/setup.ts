import { beforeAll, afterAll } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'abcdefghijklmnopqrstuvwxyz1234567890AB';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/hakimi_placeholder';
process.env.EMAIL_PROVIDER = 'console';
process.env.CORS_ORIGINS = 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';
process.env.ADMIN_ROLE_SLUGS = 'super-admin,admin';
process.env.ALLOW_BOOTSTRAP = 'false';

let mongod: MongoMemoryServer | undefined;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
});

afterAll(async () => {
  await mongod?.stop();
});