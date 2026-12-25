import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import { isCategoryCode } from './category.code.js';
import { isCategoryMediaObjectKey } from './category.image.js';
import { isAllowedMediaObjectKey } from '../storage/media.module.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const nullableObjectIdSchema = z
  .union([objectIdSchema, z.null()])
  .optional()
  .transform((v) => (v === undefined ? undefined : v));

const categoryImageSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(1, 'Image key is required.')
      .refine((v) => isAllowedMediaObjectKey(v) && isCategoryMediaObjectKey(v), {
        message:
          'Image key must be from POST /media/upload with module categories (media/categories/...).',
      }),
    url: z.string().trim().url('Image URL must be a valid HTTP or HTTPS URL.'),
    alt: z.string().trim().min(1, 'Image alt text is required.'),
  })
  .strict();

export const categoryImageInputSchema = categoryImageSchema;

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required.').max(200),
    description: z.string().trim().max(2000).optional(),
    parentId: z.union([objectIdSchema, z.null()]).optional().default(null),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    image: z.union([categoryImageSchema, z.null()]).optional(),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    parentId: nullableObjectIdSchema,
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    image: z.union([categoryImageSchema, z.null()]).optional(),
  })
  .strict();

export const categoryStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const categoryIdParamSchema = z.object({
  categoryId: z
    .string()
    .trim()
    .refine((v) => objectIdSchema.safeParse(v).success || isCategoryCode(v), {
      message: 'Invalid category id. Use a MongoDB ObjectId or code such as CA-001 / SC-001.',
    }),
});

export const categorySlugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug.'),
});

export const listCategoriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
  search: z.string().trim().max(200).optional(),
  level: z.enum(['main', 'subcategory']).optional(),
  parentId: objectIdSchema.optional(),
  parentIds: z
    .union([objectIdSchema, z.array(objectIdSchema)])
    .optional()
    .transform((value) => {
      if (value === undefined) return undefined;
      return Array.isArray(value) ? value : [value];
    }),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  sort: z.enum(['sortOrder', 'name', 'createdAt']).optional().default('sortOrder'),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
  tree: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;