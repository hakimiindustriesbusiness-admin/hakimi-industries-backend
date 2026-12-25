import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters (256 bits)'),
  JWT_ISSUER: z.string().default('hakimi-industries'),
  JWT_AUDIENCE: z.string().default('hakimi-industries-api'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  ADMIN_ROLE_SLUGS: z.string().default('super-admin,admin'),
  EMAIL_PROVIDER: z.string().optional(),
  EMAIL_FROM: z.string().email().optional(),
  ARGON2_MEMORY_COST: z.coerce.number().int().positive().default(65536),
  ARGON2_TIME_COST: z.coerce.number().int().positive().default(3),
  ARGON2_PARALLELISM: z.coerce.number().int().positive().default(4),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  TRUST_PROXY: z.coerce.number().int().min(0).max(2).optional(),
  ALLOW_BOOTSTRAP: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  AWS_REGION: z.string().default('ap-south-1'),
  S3_BUCKET: z
    .string()
    .trim()
    .min(1, 'S3_BUCKET is required.')
    .refine((v) => !/^your[-_]?(real[-_])?bucket[-_]?name$/i.test(v), {
      message: 'Set S3_BUCKET to your real AWS bucket name (not the .env.example placeholder).',
    }),
  AWS_ACCESS_KEY_ID: z.string().trim().min(1, 'AWS_ACCESS_KEY_ID is required.'),
  AWS_SECRET_ACCESS_KEY: z
    .string()
    .trim()
    .min(1, 'AWS_SECRET_ACCESS_KEY is required.'),
  S3_PUBLIC_BASE_URL: z
    .string()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim().replace(/\/$/, '') : undefined)),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${message}`);
  }
  return parsed.data;
}

export const env = loadEnv();

export const corsOrigins = env.CORS_ORIGINS.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const adminRoleSlugs = env.ADMIN_ROLE_SLUGS.split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const isProduction = env.NODE_ENV === 'production';
export const cookieSecure =
  env.COOKIE_SECURE ?? (env.NODE_ENV === 'production');

export function hasAwsCredentials(): boolean {
  return Boolean(env.AWS_ACCESS_KEY_ID?.trim() && env.AWS_SECRET_ACCESS_KEY?.trim());
}

/** True when bucket + IAM keys are set (real S3 uploads). */
export function isS3Ready(): boolean {
  return Boolean(env.S3_BUCKET && hasAwsCredentials());
}

/** @deprecated Use isS3Ready() */
export const isS3Configured = isS3Ready();

export const s3PublicBaseUrl = env.S3_PUBLIC_BASE_URL;