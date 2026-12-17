import { z } from 'zod';
import { createRoleSchema } from '../roles/role.validation.js';
import { passwordFieldSchema } from '../../shared/validation/password.validation.js';

export const bootstrapSchema = z
  .object({
    role: createRoleSchema.omit({ isActive: true }).extend({
      isActive: z.boolean().optional().default(true),
    }),
    user: z
      .object({
        firstName: z.string().trim().min(1).max(100),
        lastName: z.string().trim().min(1).max(100),
        email: z.string().trim().email().transform((v) => v.toLowerCase()),
        password: passwordFieldSchema,
      })
      .strict(),
  })
  .strict();