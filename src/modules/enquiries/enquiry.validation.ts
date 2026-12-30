import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import {
  ENQUIRY_LIST_SORT_FIELDS,
  ENQUIRY_PURCHASE_STATUS_VALUES,
  ENQUIRY_REQUIREMENT_TYPE_VALUES,
  ENQUIRY_SOURCE_VALUES,
  ENQUIRY_STATUS_VALUES,
  normalizeEnquirySource,
} from './enquiry.constants.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const phoneNumberSchema = z
  .string()
  .trim()
  .min(6, 'Phone number is too short.')
  .max(32, 'Phone number is too long.')
  .regex(/^\+?[\d\s().-]+$/, 'Phone number contains invalid characters.');

const emailSchema = z
  .string()
  .trim()
  .max(254)
  .optional()
  .refine((value) => !value || z.email().safeParse(value).success, 'Invalid email address.');

const productLineSchema = z
  .object({
    requirementType: z.enum(ENQUIRY_REQUIREMENT_TYPE_VALUES),
    categoryId: objectIdSchema.optional(),
    subcategoryId: objectIdSchema.optional(),
    productId: objectIdSchema.optional(),
    variantId: objectIdSchema.optional(),
    packagingId: objectIdSchema.optional(),
    requestedQuantity: z.coerce.number().min(0).optional(),
    requirementDescription: z.string().trim().max(5000).optional(),
  })
  .strict();

const attachmentInputSchema = z
  .object({
    fileName: z.string().trim().min(1).max(255),
    fileKey: z.string().trim().min(1).max(512),
    mimeType: z.string().trim().min(1).max(128),
    fileSize: z.coerce.number().int().min(1),
    fileUrl: z.string().trim().max(2048).optional(),
  })
  .strict();

function validateClientFields(
  data: {
    clientId?: string | null;
    clientName?: string;
    phoneNumber?: string;
  },
  ctx: z.RefinementCtx,
  requireDetails: boolean
): void {
  if (data.clientId) return;
  if (!requireDetails) return;
  if (!data.clientName?.trim()) {
    ctx.addIssue({
      code: 'custom',
      message: 'clientName is required when clientId is not provided.',
      path: ['clientName'],
    });
  }
  if (!data.phoneNumber?.trim()) {
    ctx.addIssue({
      code: 'custom',
      message: 'phoneNumber is required when clientId is not provided.',
      path: ['phoneNumber'],
    });
  }
}

const clientIdField = z.union([objectIdSchema, z.null()]).optional();

const enquirySourceSchema = z.string().trim().transform((raw, ctx) => {
  const normalized = normalizeEnquirySource(raw);
  if (!normalized) {
    ctx.addIssue({
      code: 'custom',
      message: `Invalid option: expected one of "${ENQUIRY_SOURCE_VALUES.join('"|"')}"`,
    });
    return z.NEVER;
  }
  return normalized;
});

const enquiryDateField = z
  .union([z.string().datetime({ offset: true }), z.string().datetime(), z.coerce.date()])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date;
  });

export const createEnquirySchema = z
  .object({
    enquiryDate: enquiryDateField,
    clientId: clientIdField,
    clientName: z.string().trim().min(1).max(200).optional(),
    phoneNumber: phoneNumberSchema.optional(),
    email: emailSchema,
    source: enquirySourceSchema,
    products: z.array(productLineSchema).max(50).optional(),
    originalMessage: z.string().trim().max(10000).optional(),
    attachments: z.array(attachmentInputSchema).max(20).optional(),
    status: z.enum(ENQUIRY_STATUS_VALUES).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    validateClientFields(data, ctx, data.clientId == null || data.clientId === undefined);
    if (data.status && data.status === 'quotation_created') {
      ctx.addIssue({
        code: 'custom',
        message: 'quotation_created status cannot be set manually.',
        path: ['status'],
      });
    }
  })
  .transform((data) => ({
    enquiryDate: data.enquiryDate,
    clientId: data.clientId ?? undefined,
    clientName: data.clientName?.trim(),
    phoneNumber: data.phoneNumber?.trim(),
    email: data.email?.trim() ? data.email.trim().toLowerCase() : undefined,
    source: data.source,
    products: data.products,
    originalMessage: data.originalMessage?.trim() || undefined,
    attachments: data.attachments,
    status: data.status ?? 'new',
  }));

export const updateEnquirySchema = z
  .object({
    enquiryDate: enquiryDateField,
    clientId: clientIdField,
    clientName: z.string().trim().min(1).max(200).optional(),
    phoneNumber: phoneNumberSchema.optional(),
    email: emailSchema,
    source: enquirySourceSchema.optional(),
    products: z.array(productLineSchema).max(50).optional(),
    originalMessage: z.string().trim().max(10000).optional(),
    status: z.enum(ENQUIRY_STATUS_VALUES).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.clientId === null) {
      validateClientFields(
        { clientId: null, clientName: data.clientName, phoneNumber: data.phoneNumber },
        ctx,
        true
      );
    }
    if (data.status === 'quotation_created') {
      ctx.addIssue({
        code: 'custom',
        message: 'quotation_created status cannot be set manually.',
        path: ['status'],
      });
    }
  })
  .transform((data) => ({
    enquiryDate: data.enquiryDate,
    clientId: data.clientId === undefined ? undefined : data.clientId ?? undefined,
    clientName: data.clientName?.trim(),
    phoneNumber: data.phoneNumber?.trim(),
    email:
      data.email === undefined
        ? undefined
        : data.email.trim()
          ? data.email.trim().toLowerCase()
          : undefined,
    source: data.source,
    products: data.products,
    originalMessage: data.originalMessage === undefined ? undefined : data.originalMessage.trim() || undefined,
    status: data.status,
  }));

export const updatePurchaseStatusSchema = z
  .object({
    purchaseStatus: z.enum(ENQUIRY_PURCHASE_STATUS_VALUES),
  })
  .strict();

export const addInternalNoteSchema = z
  .object({
    message: z.string().trim().min(1).max(5000),
  })
  .strict();

export const enquiryIdParamSchema = z.object({
  id: objectIdSchema,
});

export const enquiryAttachmentParamSchema = z.object({
  id: objectIdSchema,
  attachmentId: objectIdSchema,
});

export const enquiryClientIdParamSchema = z.object({
  clientId: objectIdSchema,
});

const listSortFieldSchema = z.union([z.enum(ENQUIRY_LIST_SORT_FIELDS), z.literal('date')]);

function listQueryBase() {
  return z.object({
    page: z.coerce.number().int().min(1).optional(),
    perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    search: z.string().trim().max(200).optional(),
    enquiryNumber: z.string().trim().max(32).optional(),
    clientName: z.string().trim().max(200).optional(),
    phoneNumber: z.string().trim().max(32).optional(),
    clientId: objectIdSchema.optional(),
    source: enquirySourceSchema.optional(),
    status: z.enum(ENQUIRY_STATUS_VALUES).optional(),
    purchaseStatus: z.enum(ENQUIRY_PURCHASE_STATUS_VALUES).optional(),
    enquiryDateFrom: enquiryDateField,
    enquiryDateTo: enquiryDateField,
    sortBy: listSortFieldSchema.optional(),
    sort: listSortFieldSchema.optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    order: z.enum(['asc', 'desc']).optional(),
  });
}

function transformListQuery(data: z.infer<ReturnType<typeof listQueryBase>>) {
  return {
    page: data.page,
    perPage: data.perPage ?? data.limit,
    search: data.search,
    enquiryNumber: data.enquiryNumber,
    clientName: data.clientName,
    phoneNumber: data.phoneNumber,
    clientId: data.clientId,
    source: data.source,
    status: data.status,
    purchaseStatus: data.purchaseStatus,
    enquiryDateFrom: data.enquiryDateFrom,
    enquiryDateTo: data.enquiryDateTo,
    sortBy:
      data.sortBy === 'date' || data.sort === 'date'
        ? 'enquiryDate'
        : (data.sortBy ?? data.sort ?? 'enquiryDate'),
    direction: data.sortOrder ?? data.order ?? 'desc',
  };
}

export const listEnquiriesQuerySchema = listQueryBase().transform(transformListQuery);

export const enquiryStatisticsQuerySchema = listQueryBase()
  .omit({ status: true, purchaseStatus: true, enquiryNumber: true, phoneNumber: true })
  .extend({
    status: z.enum(ENQUIRY_STATUS_VALUES).optional(),
    purchaseStatus: z.enum(ENQUIRY_PURCHASE_STATUS_VALUES).optional(),
  })
  .transform(transformListQuery);

export const listClientEnquiriesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
  })
  .transform((data) => ({
    page: data.page,
    perPage: data.perPage ?? data.limit,
  }));

export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;
export type UpdateEnquiryInput = z.infer<typeof updateEnquirySchema>;