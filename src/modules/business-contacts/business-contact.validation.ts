import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import {
  BUSINESS_CONTACT_LIST_SORT_FIELDS,
  BUSINESS_CONTACT_STATUS_VALUES,
} from './business-contact.constants.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const phoneNumberSchema = z
  .string()
  .trim()
  .min(6, 'Phone number is too short.')
  .max(32, 'Phone number is too long.')
  .regex(/^\+?[\d\s().-]+$/, 'Phone number contains invalid characters.');

function resolveContactName(
  data: { contactName?: string; name?: string },
  ctx: z.RefinementCtx
): void {
  const raw = data.contactName?.trim() || data.name?.trim();
  if (!raw) {
    ctx.addIssue({
      code: 'custom',
      message: 'Contact name is required.',
      path: ['contactName'],
    });
    return;
  }
  if (raw.length > 200) {
    ctx.addIssue({
      code: 'custom',
      message: 'Contact name must be at most 200 characters.',
      path: ['contactName'],
    });
  }
}

export const createBusinessContactSchema = z
  .object({
    contactName: z.string().trim().min(1).max(200).optional(),
    /** Alias accepted from admin UI — maps to `contactName`. */
    name: z.string().trim().min(1).max(200).optional(),
    phoneNumber: phoneNumberSchema,
    businessCategoryId: objectIdSchema,
    email: z
      .string()
      .trim()
      .max(254)
      .optional()
      .refine((value) => !value || z.email().safeParse(value).success, 'Invalid email address.'),
    status: z.enum(BUSINESS_CONTACT_STATUS_VALUES).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    resolveContactName(data, ctx);
  })
  .transform((data) => ({
    contactName: (data.contactName?.trim() || data.name?.trim())!,
    phoneNumber: data.phoneNumber.trim(),
    businessCategoryId: data.businessCategoryId,
    email: data.email?.trim() ? data.email.trim().toLowerCase() : undefined,
    status: data.status ?? 'active',
  }));

export const updateBusinessContactSchema = z
  .object({
    contactName: z.string().trim().min(1).max(200).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    phoneNumber: phoneNumberSchema.optional(),
    businessCategoryId: objectIdSchema.optional(),
    email: z
      .string()
      .trim()
      .max(254)
      .optional()
      .refine((value) => !value || z.email().safeParse(value).success, 'Invalid email address.'),
    status: z.enum(BUSINESS_CONTACT_STATUS_VALUES).optional(),
  })
  .strict()
  .transform((data) => ({
    contactName:
      data.contactName !== undefined
        ? data.contactName.trim()
        : data.name !== undefined
          ? data.name.trim()
          : undefined,
    phoneNumber: data.phoneNumber?.trim(),
    businessCategoryId: data.businessCategoryId,
    email:
      data.email === undefined ? undefined : data.email.trim() ? data.email.trim().toLowerCase() : undefined,
    status: data.status,
  }));

export const businessContactStatusSchema = z
  .object({
    status: z.enum(BUSINESS_CONTACT_STATUS_VALUES),
  })
  .strict();

export const businessContactIdParamSchema = z.object({
  id: objectIdSchema,
});

const listSortFieldSchema = z.union([
  z.enum(BUSINESS_CONTACT_LIST_SORT_FIELDS),
  z.literal('name'),
]);

export const listBusinessContactsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    search: z.string().trim().max(200).optional(),
    businessCategoryId: objectIdSchema.optional(),
    status: z.enum(BUSINESS_CONTACT_STATUS_VALUES).optional(),
    sortBy: listSortFieldSchema.optional(),
    sort: listSortFieldSchema.optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    order: z.enum(['asc', 'desc']).optional(),
  })
  .transform((data) => ({
    page: data.page,
    perPage: data.perPage ?? data.limit,
    search: data.search,
    businessCategoryId: data.businessCategoryId,
    status: data.status,
    sortBy:
      data.sortBy === 'name' || data.sort === 'name'
        ? 'contactName'
        : (data.sortBy ?? data.sort ?? 'createdAt'),
    direction: data.sortOrder ?? data.order ?? 'desc',
  }));

export const listActiveBusinessContactsQuerySchema = z.object({
  businessCategoryId: objectIdSchema.optional(),
});

export type CreateBusinessContactInput = z.infer<typeof createBusinessContactSchema>;
export type UpdateBusinessContactInput = z.infer<typeof updateBusinessContactSchema>;