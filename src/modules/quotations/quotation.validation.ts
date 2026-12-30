import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import {
  QUOTATION_DELIVERY_CHANNELS,
  QUOTATION_DISCOUNT_TYPES,
  QUOTATION_GST_TYPES,
  QUOTATION_ITEM_TYPES,
  QUOTATION_LIST_SORT_FIELDS,
  QUOTATION_STATUS_VALUES,
} from './quotation.constants.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const quotationDateField = z
  .union([z.string().datetime({ offset: true }), z.string().datetime(), z.coerce.date()])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date;
  });

const expirationDateField = z
  .union([
    z.string().datetime({ offset: true }),
    z.string().datetime(),
    z.coerce.date(),
    z.null(),
  ])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  });

function refineExpirationDate(
  data: { expirationDate?: Date | null; includeExpirationDateInPdf?: boolean },
  ctx: z.RefinementCtx
): void {
  const include = data.includeExpirationDateInPdf ?? false;
  const expiration = data.expirationDate;
  if (include && (expiration === null || expiration === undefined)) {
    ctx.addIssue({
      code: 'custom',
      message: 'expirationDate is required when includeExpirationDateInPdf is true.',
      path: ['expirationDate'],
    });
  }
}

const quotationSnapshotLineSchema = z
  .object({
    line: z.string().trim().min(1).max(20000),
  })
  .strict();

/** `templateName` is stored on the quotation after save; clients may echo it — stripped before resolve. */
const quotationTermsSnapshotSchema = z
  .object({
    templateId: z.union([objectIdSchema, z.null()]).optional(),
    templateName: z.string().trim().max(200).optional(),
    terms: z.array(quotationSnapshotLineSchema).min(1).max(200),
  })
  .strict()
  .transform(({ templateName: _templateName, ...rest }) => rest);

const quotationPrivacyPolicySnapshotSchema = z
  .object({
    templateId: z.union([objectIdSchema, z.null()]).optional(),
    templateName: z.string().trim().max(200).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    policies: z.array(quotationSnapshotLineSchema).min(1).max(200),
  })
  .strict()
  .transform(({ templateName: _templateName, ...rest }) => rest);

const lineItemInputSchema = z
  .object({
    itemType: z.enum(QUOTATION_ITEM_TYPES),
    categoryId: objectIdSchema.optional(),
    subcategoryId: objectIdSchema.optional(),
    productId: objectIdSchema.optional(),
    variantId: objectIdSchema.optional(),
    packagingId: objectIdSchema.optional(),
    productName: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(5000).optional(),
    quantity: z.coerce.number().positive(),
    unit: z.string().trim().min(1).max(32).optional(),
    unitPrice: z.coerce.number().min(0),
    discountType: z.enum(QUOTATION_DISCOUNT_TYPES).nullable().optional(),
    discountValue: z.coerce.number().min(0).optional(),
    priceIncludesGst: z.boolean().optional(),
    hsnCode: z.string().trim().max(20).nullable().optional(),
    gstApplicable: z.boolean().optional(),
    gstType: z.enum(QUOTATION_GST_TYPES).nullable().optional(),
    gstValue: z.coerce.number().min(0).optional(),
  })
  .strict();

export const createQuotationSchema = z
  .object({
    clientId: objectIdSchema,
    enquiryId: objectIdSchema.nullable().optional(),
    currency: z.string().trim().length(3).optional(),
    placeOfSupplyState: z.string().trim().min(1).max(100).optional(),
    placeOfSupplyStateCode: z.string().trim().min(1).max(4).optional(),
    items: z.array(lineItemInputSchema).min(1).max(100),
    termsAndConditions: quotationTermsSnapshotSchema.nullable().optional(),
    privacyPolicy: quotationPrivacyPolicySnapshotSchema.nullable().optional(),
    customerNotes: z.string().trim().max(5000).nullable().optional(),
    internalNotes: z.string().trim().max(5000).nullable().optional(),
    expirationDate: expirationDateField,
    includeExpirationDateInPdf: z.boolean().optional(),
  })
  .strict()
  .superRefine(refineExpirationDate)
  .transform((data) => ({
    ...data,
    enquiryId: data.enquiryId ?? null,
    currency: (data.currency ?? 'INR').toUpperCase(),
    termsAndConditions: data.termsAndConditions === undefined ? undefined : data.termsAndConditions,
    privacyPolicy: data.privacyPolicy === undefined ? undefined : data.privacyPolicy,
    customerNotes: data.customerNotes ?? null,
    internalNotes: data.internalNotes ?? null,
    expirationDate: data.expirationDate ?? null,
    includeExpirationDateInPdf: data.includeExpirationDateInPdf ?? false,
  }));

export const updateQuotationSchema = z
  .object({
    currency: z.string().trim().length(3).optional(),
    placeOfSupplyState: z.string().trim().min(1).max(100).optional(),
    placeOfSupplyStateCode: z.string().trim().min(1).max(4).optional(),
    items: z.array(lineItemInputSchema).min(1).max(100).optional(),
    termsAndConditions: quotationTermsSnapshotSchema.nullable().optional(),
    privacyPolicy: quotationPrivacyPolicySnapshotSchema.nullable().optional(),
    customerNotes: z.string().trim().max(5000).nullable().optional(),
    internalNotes: z.string().trim().max(5000).nullable().optional(),
    expirationDate: expirationDateField,
    includeExpirationDateInPdf: z.boolean().optional(),
  })
  .strict();

export const sendQuotationSchema = z
  .object({
    channel: z.enum(QUOTATION_DELIVERY_CHANNELS).optional(),
    recipient: z.string().trim().min(3).max(254).optional(),
    message: z.string().trim().max(5000).optional(),
    subject: z.string().trim().max(200).optional(),
  })
  .strict();

export const calculateQuotationSchema = z
  .object({
    placeOfSupplyState: z.string().trim().min(1).max(100).optional(),
    placeOfSupplyStateCode: z.string().trim().min(1).max(4).optional(),
    items: z.array(lineItemInputSchema).max(100).optional(),
  })
  .strict();

export const updateQuotationStatusSchema = z
  .object({
    status: z.enum(QUOTATION_STATUS_VALUES),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.status === 'sent') {
      ctx.addIssue({
        code: 'custom',
        message: 'sent status can only be set via POST /quotations/:id/send.',
        path: ['status'],
      });
    }
  });

export const generatePdfSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export const quotationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const quotationPdfVersionParamSchema = z.object({
  id: objectIdSchema,
  version: z.coerce.number().int().min(1),
});

const listSortFieldSchema = z.union([z.enum(QUOTATION_LIST_SORT_FIELDS), z.literal('date')]);

function listQueryBase() {
  return z.object({
    page: z.coerce.number().int().min(1).optional(),
    perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    search: z.string().trim().max(200).optional(),
    quotationNumber: z.string().trim().max(32).optional(),
    customerName: z.string().trim().max(200).optional(),
    phoneNumber: z.string().trim().max(32).optional(),
    clientId: objectIdSchema.optional(),
    enquiryId: objectIdSchema.optional(),
    status: z.enum(QUOTATION_STATUS_VALUES).optional(),
    quotationDateFrom: quotationDateField,
    quotationDateTo: quotationDateField,
    dateFrom: quotationDateField,
    dateTo: quotationDateField,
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
    quotationNumber: data.quotationNumber,
    customerName: data.customerName,
    phoneNumber: data.phoneNumber,
    clientId: data.clientId,
    enquiryId: data.enquiryId,
    status: data.status,
    quotationDateFrom: data.quotationDateFrom ?? data.dateFrom,
    quotationDateTo: data.quotationDateTo ?? data.dateTo,
    sortBy:
      data.sortBy === 'date' || data.sort === 'date'
        ? 'quotationDate'
        : (data.sortBy ?? data.sort ?? 'quotationDate'),
    direction: data.sortOrder ?? data.order ?? 'desc',
  };
}

export const listQuotationsQuerySchema = listQueryBase().transform(transformListQuery);

export const quotationStatisticsQuerySchema = listQueryBase()
  .omit({ status: true, quotationNumber: true, phoneNumber: true })
  .extend({
    status: z.enum(QUOTATION_STATUS_VALUES).optional(),
    quotationNumber: z.string().trim().max(32).optional(),
    phoneNumber: z.string().trim().max(32).optional(),
  })
  .transform(transformListQuery);

export type CreateQuotationInput = z.infer<typeof createQuotationSchema>;
export type UpdateQuotationInput = z.infer<typeof updateQuotationSchema>;
export type CalculateQuotationInput = z.infer<typeof calculateQuotationSchema>;