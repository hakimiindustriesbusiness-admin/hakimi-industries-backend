import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import { isProductMediaObjectKey } from './product.image.js';
import { isAllowedMediaObjectKey } from '../storage/media.module.js';
import { PRODUCT_GST_TYPE_VALUES, PRODUCT_STATUS_VALUES } from './product.constants.js';
import { isProductCode } from './product.code.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const productImageSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(1, 'Image key is required.')
      .refine((v) => isAllowedMediaObjectKey(v) && isProductMediaObjectKey(v), {
        message:
          'Image key must be from POST /media/upload with module products (media/products/...).',
      }),
    url: z.string().trim().url('Image URL must be a valid HTTP or HTTPS URL.'),
    alt: z.string().trim().min(1, 'Image alt text is required.'),
  })
  .strict();

const galleryImageSchema = productImageSchema.extend({
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

const productSeoSchema = z
  .object({
    metaTitle: z.string().trim().min(1).max(200),
    metaDescription: z.string().trim().min(1).max(500),
    metaKeywords: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
  })
  .strict();

const hsnCodeSchema = z
  .union([z.string().trim().min(1).max(20), z.literal(''), z.null()])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === '' || value === null) return null;
    return value;
  });

const productGstFields = {
  hsnCode: hsnCodeSchema,
  gstApplicable: z.boolean().optional(),
  gstType: z.enum(PRODUCT_GST_TYPE_VALUES).optional(),
  gstValue: z.coerce.number().min(0).optional(),
};

export const createProductSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required.').max(200),
    categoryId: objectIdSchema,
    subcategoryId: objectIdSchema,
    shortDescription: z.string().trim().min(1).max(500),
    fullDescription: z.string().trim().min(1).max(10000),
    thumbnailImage: productImageSchema,
    galleryImages: z.array(galleryImageSchema).max(20).optional().default([]),
    status: z.enum(PRODUCT_STATUS_VALUES).optional().default('active'),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    isFeatured: z.boolean().optional().default(false),
    listPrice: z.coerce.number().min(0).nullable().optional(),
    ...productGstFields,
    seo: productSeoSchema,
  })
  .strict()
  .transform((data) => ({
    ...data,
    hsnCode: data.hsnCode === undefined ? null : data.hsnCode,
    gstApplicable: data.gstApplicable ?? true,
    gstType: data.gstType ?? 'percentage',
    gstValue: data.gstValue ?? 0,
    listPrice: data.listPrice === undefined ? null : data.listPrice,
  }));

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    categoryId: objectIdSchema.optional(),
    subcategoryId: objectIdSchema.optional(),
    shortDescription: z.string().trim().min(1).max(500).optional(),
    fullDescription: z.string().trim().min(1).max(10000).optional(),
    thumbnailImage: productImageSchema.optional(),
    galleryImages: z.array(galleryImageSchema).max(20).optional(),
    status: z.enum(PRODUCT_STATUS_VALUES).optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    isFeatured: z.boolean().optional(),
    listPrice: z.coerce.number().min(0).nullable().optional(),
    ...productGstFields,
    seo: productSeoSchema.optional(),
  })
  .strict();

export const productStatusSchema = z
  .object({
    status: z.enum(PRODUCT_STATUS_VALUES),
  })
  .strict();

export const productIdParamSchema = z.object({
  productId: z
    .string()
    .trim()
    .refine((v) => objectIdSchema.safeParse(v).success || isProductCode(v), {
      message: 'Invalid product id. Use a MongoDB ObjectId or code such as PR-001.',
    }),
});

export const productSlugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug.'),
});

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
  search: z.string().trim().max(200).optional(),
  categoryId: objectIdSchema.optional(),
  subcategoryId: objectIdSchema.optional(),
  status: z.enum(PRODUCT_STATUS_VALUES).optional(),
  isFeatured: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;