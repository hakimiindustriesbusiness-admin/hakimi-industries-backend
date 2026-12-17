import { z } from 'zod';
import { passwordWithConfirmationSchema } from '../../shared/validation/password.validation.js';
import { PASSWORD_MAX } from '../../shared/constants.js';

export const loginSchema = z.object({
  email: z.string().trim().email('A valid email is required.').transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters.`),
});

export const firstLoginChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
  })
  .merge(passwordWithConfirmationSchema)
  .transform(({ confirmPassword: _c, password, currentPassword }) => ({
    currentPassword,
    newPassword: password,
  }));

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
  })
  .merge(passwordWithConfirmationSchema)
  .transform(({ confirmPassword: _c, password, currentPassword }) => ({
    currentPassword,
    newPassword: password,
  }));