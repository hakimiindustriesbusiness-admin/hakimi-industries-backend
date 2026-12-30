import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import {
  BUSINESS_CATEGORY_LIST_SORT_FIELDS,
  BUSINESS_CATEGORY_STATUS_VALUES,
} from './business-category.constants.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const listSortFieldSchema = z.union([
  z.enum(BUSINESS_CATEGORY_LIST_SORT_FIELDS),
  z.literal('categoryName'),
]);

function resolveName(data: { name?: string; categoryName?: string }, ctx: z.RefinementCtx): string | null {
  const raw = data.name?.trim() || data.categoryName?.trim();
  if (!raw) {
    ctx.addIssue({
      code: 'custom',
      message: 'Name is required.',
      path: ['name'],
    });
    return null;
  }
  if (raw.length > 200) {
    ctx.addIssue({
      code: 'custom',
      message: 'Name must be at most 200 characters.',
      path: ['name'],
    });
    return null;
  }
  return raw;
}

export const createBusinessCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    /** Legacy alias — prefer `name`. */
    categoryName: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(BUSINESS_CATEGORY_STATUS_VALUES).optional(),
    categoryCode: z.string().optional(),
    isDeleted: z.boolean().optional(),
    createdBy: z.string().optional(),
    updatedBy: z.string().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    resolveName(data, ctx);
  })
  .transform((data) => ({
    name: (data.name?.trim() || data.categoryName?.trim())!,
    description: data.description?.trim() || undefined,
    sortOrder: data.sortOrder ?? 1,
    status: data.status ?? 'active',
  }));

export const updateBusinessCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    categoryName: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(BUSINESS_CATEGORY_STATUS_VALUES).optional(),
    categoryCode: z.string().optional(),
    isDeleted: z.boolean().optional(),
    createdBy: z.string().optional(),
    updatedBy: z.string().optional(),
    _id: z.string().optional(),
    createdAt: z.string().optional(),
  })
  .strict()
  .transform((data) => ({
    name:
      data.name !== undefined
        ? data.name.trim()
        : data.categoryName !== undefined
          ? data.categoryName.trim()
          : undefined,
    description:
      data.description === undefined ? undefined : data.description.trim() || undefined,
    sortOrder: data.sortOrder,
    status: data.status,
  }));

export const businessCategoryStatusSchema = z
  .object({
    status: z.enum(BUSINESS_CATEGORY_STATUS_VALUES),
  })
  .strict();

export const businessCategoryIdParamSchema = z.object({
  id: objectIdSchema,
});

export const listBusinessCategoriesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    search: z.string().trim().max(200).optional(),
    status: z.enum(BUSINESS_CATEGORY_STATUS_VALUES).optional(),
    sortBy: listSortFieldSchema.optional(),
    sort: listSortFieldSchema.optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    order: z.enum(['asc', 'desc']).optional(),
  })
  .transform((data) => ({
    page: data.page,
    perPage: data.perPage ?? data.limit,
    search: data.search,
    status: data.status,
    sortBy:
      data.sortBy === 'categoryName' || data.sort === 'categoryName'
        ? 'name'
        : (data.sortBy ?? data.sort ?? 'sortOrder'),
    direction: data.sortOrder ?? data.order ?? 'asc',
  }));

export type CreateBusinessCategoryInput = z.infer<typeof createBusinessCategorySchema>;
export type UpdateBusinessCategoryInput = z.infer<typeof updateBusinessCategorySchema>;
export type ListBusinessCategoriesQuery = z.infer<typeof listBusinessCategoriesQuerySchema>;