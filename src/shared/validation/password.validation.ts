import { z } from 'zod';
import { PASSWORD_MAX, PASSWORD_MIN, PASSWORD_SPECIAL_CHARS } from '../constants.js';

const specialCharRegex = new RegExp(
  `[${PASSWORD_SPECIAL_CHARS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}]`
);

export const passwordFieldSchema = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters.`)
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must contain at least one digit.')
  .regex(specialCharRegex, `Password must contain at least one special character from ${PASSWORD_SPECIAL_CHARS}.`)
  .refine((v) => !/\s/.test(v), 'Password must not contain spaces.');

export const passwordWithConfirmationSchema = z
  .object({
    password: passwordFieldSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Password confirmation does not match.',
    path: ['confirmPassword'],
  });