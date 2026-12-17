import { z } from 'zod';
import { MEDIA_MODULE_NAME_PATTERN } from './storage.constants.js';
import { isAllowedMediaObjectKey } from './media.module.js';

export const deleteMediaSchema = z
  .object({
    objectKey: z
      .string()
      .trim()
      .min(1)
      .refine(isAllowedMediaObjectKey, {
        message: 'objectKey must be media/<module>/<filename> from POST /media/upload.',
      }),
  })
  .strict();

export const uploadMediaModuleSchema = z
  .object({
    module: z
      .string()
      .trim()
      .min(1, 'module is required')
      .transform((v) => v.toLowerCase())
      .refine((v) => MEDIA_MODULE_NAME_PATTERN.test(v), {
        message: 'Invalid module name (e.g. users, logo).',
      }),
  })
  .strict();