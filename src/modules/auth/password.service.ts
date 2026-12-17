import { randomInt } from 'crypto';
import argon2 from 'argon2';
import { env } from '../../config/env.js';
import { passwordFieldSchema } from '../../shared/validation/password.validation.js';

const ARGON_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: env.ARGON2_MEMORY_COST,
  timeCost: env.ARGON2_TIME_COST,
  parallelism: env.ARGON2_PARALLELISM,
} as const;

export const passwordService = {
  async hash(plain: string): Promise<string> {
    return (await argon2.hash(plain, ARGON_OPTIONS)) as string;
  },

  async verify(hash: string, plain: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false;
    }
  },

  generateTemporaryPassword(): string {
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const digits = '0123456789';
    const special = '@#$%&*!';
    const all = upper + lower + digits + special;

    const chars = [
      upper[randomInt(upper.length)]!,
      lower[randomInt(lower.length)]!,
      digits[randomInt(digits.length)]!,
      special[randomInt(special.length)]!,
    ];

    while (chars.length < 12) {
      chars.push(all[randomInt(all.length)]!);
    }

    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j]!, chars[i]!];
    }

    const password = chars.join('');
    const parsed = passwordFieldSchema.safeParse(password);
    if (!parsed.success) {
      return this.generateTemporaryPassword();
    }
    return password;
  },
};