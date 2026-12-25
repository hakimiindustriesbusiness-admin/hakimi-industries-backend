import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import { VARIANT_STATUS_VALUES } from './product-variant.constants.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const attributeValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.string()),
]);

export const variantAttributesSchema = z.record(z.string().min(1).max(64), attributeValueSchema);

const variantNameFields = {
  variantName: z.string().trim().min(1).max(200).optional(),
  /** Alias accepted from admin UI */
  name: z.string().trim().min(1).max(200).optional(),
};

function requireVariantName<T extends { variantName?: string; name?: string }>(
  data: T,
  ctx: z.RefinementCtx
): void {
  if (!data.variantName?.trim() && !data.name?.trim()) {
    ctx.addIssue({
      code: 'custom',
      message: 'Either variantName or name is required.',
      path: ['name'],
    });
  }
}

function pickVariantName(data: { variantName?: string; name?: string }): string {
  return (data.variantName ?? data.name)!.trim();
}

export const createProductVariantSchema = z
  .object({
    categoryId: objectIdSchema,
    subcategoryId: objectIdSchema,
    productId: objectIdSchema,
    ...variantNameFields,
    attributes: variantAttributesSchema,
    isDefault: z.boolean().optional().default(false),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(VARIANT_STATUS_VALUES).optional().default('active'),
  })
  .strict()
  .superRefine(requireVariantName)
  .transform((data) => ({
    categoryId: data.categoryId,
    subcategoryId: data.subcategoryId,
    productId: data.productId,
    variantName: pickVariantName(data),
    attributes: data.attributes,
    isDefault: data.isDefault ?? false,
    sortOrder: data.sortOrder,
    status: data.status ?? 'active',
  }));

export const updateProductVariantSchema = z
  .object({
    ...variantNameFields,
    attributes: variantAttributesSchema.optional(),
    isDefault: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(VARIANT_STATUS_VALUES).optional(),
  })
  .strict()
  .transform((data) => ({
    variantName: data.variantName !== undefined || data.name !== undefined
      ? pickVariantName(data)
      : undefined,
    attributes: data.attributes,
    isDefault: data.isDefault,
    sortOrder: data.sortOrder,
    status: data.status,
  }));

export const variantStatusSchema = z
  .object({
    status: z.enum(VARIANT_STATUS_VALUES),
  })
  .strict();

export const productIdParamSchema = z.object({
  productId: objectIdSchema,
});

export const variantIdParamSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema,
});

export const listProductVariantsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
  search: z.string().trim().max(200).optional(),
  status: z.enum(VARIANT_STATUS_VALUES).optional(),
  sort: z
    .enum(['updatedAt', 'createdAt', 'sortOrder', 'variantCode', 'variantName'])
    .optional()
    .default('updatedAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const listGlobalProductVariantsQuerySchema = listProductVariantsQuerySchema.extend({
  productId: objectIdSchema.optional(),
  categoryId: objectIdSchema.optional(),
  subcategoryId: objectIdSchema.optional(),
});

export const listVariantProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
  search: z.string().trim().max(200).optional(),
  categoryId: objectIdSchema.optional(),
  subcategoryId: objectIdSchema.optional(),
  sort: z.enum(['sortOrder', 'name', 'createdAt', 'productCode']).optional().default('name'),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
});

export type CreateProductVariantInput = z.infer<typeof createProductVariantSchema>;
export type UpdateProductVariantInput = z.infer<typeof updateProductVariantSchema>;