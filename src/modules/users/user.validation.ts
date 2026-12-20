import { z } from 'zod';
import { isAllowedMediaObjectKey } from '../storage/media.module.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+\d][\d\s\-()]{6,20}$/, 'Invalid phone number format.')
  .optional();

const profileImageSchema = z
  .object({
    profileImageKey: z
      .string()
      .trim()
      .min(1)
      .refine((v) => isAllowedMediaObjectKey(v), {
        message: 'profileImageKey must be a key from POST /media/upload (media/<module>/...).',
      }),
    profileImageURL: z.string().url(),
  })
  .strict();

const addressSchema = z
  .object({
    addressLine1: z.string().trim().optional(),
    addressLine2: z.string().trim().optional(),
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    country: z.string().trim().optional(),
    postalCode: z.string().trim().optional(),
  })
  .strict();

export const createUserSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required.'),
    lastName: z.string().trim().min(1, 'Last name is required.'),
    email: z.string().trim().email().transform((v) => v.toLowerCase()),
    phone: phoneSchema,
    roleId: objectIdSchema,
    profileImage: profileImageSchema.optional(),
    address: addressSchema.optional(),
  })
  .strict();

export const updateUserSchema = z
  .object({
    firstName: z.string().trim().min(1).optional(),
    lastName: z.string().trim().min(1).optional(),
    email: z.string().trim().email().transform((v) => v.toLowerCase()).optional(),
    phone: phoneSchema,
    roleId: objectIdSchema.optional(),
    profileImage: profileImageSchema.optional(),
    address: addressSchema.optional(),
  })
  .strict();

export const userStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  perPage: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(200).optional(),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export const userIdParamSchema = z.object({
  userId: objectIdSchema,
});