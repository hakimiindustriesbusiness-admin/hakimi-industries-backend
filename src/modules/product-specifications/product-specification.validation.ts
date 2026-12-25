import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import {
  ATTRIBUTE_TEXT_MAX_LENGTH,
  ATTRIBUTE_TYPE_VALUES,
  SPECIFICATION_STATUS_VALUES,
} from './product-specification.constants.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const optionSchema = z
  .object({
    label: z.string().trim().min(1).max(200),
    displayLabel: z.string().trim().min(1).max(200),
    value: z.string().trim().min(1).max(200),
  })
  .strict();

const lengthSchema = z.coerce.number().int().min(0).max(ATTRIBUTE_TEXT_MAX_LENGTH);

const attributeSchema = z
  .object({
    label: z.string().trim().min(1).max(200),
    type: z.enum(ATTRIBUTE_TYPE_VALUES),
    required: z.boolean().optional().default(false),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    isActive: z.boolean().optional().default(true),
    options: z.array(optionSchema).max(100).optional().default([]),
    unit: z.string().trim().min(1).max(32).optional(),
    placeholder: z.string().trim().min(1).max(200).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    minLength: lengthSchema.optional(),
    maxLength: lengthSchema.optional(),
  })
  .strict();

export const createProductSpecificationSchema = z
  .object({
    categoryId: objectIdSchema,
    subcategoryId: objectIdSchema,
    attributes: z.array(attributeSchema).min(1).max(100),
    status: z.enum(SPECIFICATION_STATUS_VALUES).optional().default('active'),
  })
  .strict();

export const updateProductSpecificationSchema = z
  .object({
    attributes: z.array(attributeSchema).min(1).max(100),
    status: z.enum(SPECIFICATION_STATUS_VALUES).optional(),
  })
  .strict();

export const productSpecificationStatusSchema = z
  .object({
    status: z.enum(SPECIFICATION_STATUS_VALUES),
  })
  .strict();

export const productSpecificationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const productSpecificationSubcategoryParamSchema = z.object({
  subcategoryId: objectIdSchema,
});

export const listProductSpecificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
  search: z.string().trim().max(200).optional(),
  categoryId: objectIdSchema.optional(),
  subcategoryId: objectIdSchema.optional(),
  status: z.enum(SPECIFICATION_STATUS_VALUES).optional(),
  sort: z.enum(['updatedAt', 'createdAt', 'status']).optional().default('updatedAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type CreateProductSpecificationInput = z.infer<typeof createProductSpecificationSchema>;
export type UpdateProductSpecificationInput = z.infer<typeof updateProductSpecificationSchema>;