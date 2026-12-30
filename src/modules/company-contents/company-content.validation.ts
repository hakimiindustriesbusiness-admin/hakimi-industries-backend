import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import {
  COMPANY_CONTENT_LIST_SORT_FIELDS,
  COMPANY_CONTENT_STATUS_VALUES,
  COMPANY_CONTENT_TYPES,
} from './company-content.constants.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const contentLineEntrySchema = z
  .object({
    _id: objectIdSchema.optional(),
    line: z.string().trim().min(1).max(20000),
    isVisible: z.boolean(),
  })
  .strict();

const policyEntrySchema = contentLineEntrySchema;
const termEntrySchema = contentLineEntrySchema;

function validatePrivacyStructure(
  data: {
    contentType: string;
    isDefault?: boolean;
    policies: unknown[];
    terms: unknown[];
  },
  ctx: z.RefinementCtx
): void {
  if (data.contentType !== 'privacy_policy') return;
  if ((data.terms as unknown[]).length > 0) {
    ctx.addIssue({ code: 'custom', message: 'terms must be empty for privacy policy.', path: ['terms'] });
  }
  if ((data.policies as unknown[]).length < 1) {
    ctx.addIssue({ code: 'custom', message: 'At least one policy is required.', path: ['policies'] });
  }
}

function validateTermsStructure(
  data: {
    contentType: string;
    policies: unknown[];
    terms: unknown[];
  },
  ctx: z.RefinementCtx
): void {
  if (data.contentType !== 'terms_conditions') return;
  if ((data.policies as unknown[]).length > 0) {
    ctx.addIssue({ code: 'custom', message: 'policies must be empty for terms & conditions.', path: ['policies'] });
  }
  if ((data.terms as unknown[]).length < 1) {
    ctx.addIssue({ code: 'custom', message: 'At least one term is required.', path: ['terms'] });
  }
}

export const createCompanyContentSchema = z
  .object({
    contentType: z.enum(COMPANY_CONTENT_TYPES),
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5000).nullable().optional(),
    isDefault: z.boolean().optional().default(false),
    policies: z.array(policyEntrySchema).optional().default([]),
    terms: z.array(termEntrySchema).optional().default([]),
    status: z.enum(COMPANY_CONTENT_STATUS_VALUES).optional().default('active'),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  })
  .strict()
  .superRefine((data, ctx) => {
    validatePrivacyStructure(data, ctx);
    validateTermsStructure(data, ctx);
  })
  .transform((data) => ({
    ...data,
    description: data.description?.trim() ? data.description.trim() : null,
    policies: data.contentType === 'terms_conditions' ? [] : data.policies,
    terms: data.contentType === 'privacy_policy' ? [] : data.terms,
  }));

export const updateCompanyContentSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    policies: z.array(policyEntrySchema).optional(),
    terms: z.array(termEntrySchema).optional(),
    status: z.enum(COMPANY_CONTENT_STATUS_VALUES).optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .strict();

export const companyContentStatusSchema = z
  .object({
    status: z.enum(COMPANY_CONTENT_STATUS_VALUES),
  })
  .strict();

export const companyContentDefaultSchema = z
  .object({
    isDefault: z.boolean(),
  })
  .strict();

export const companyContentIdParamSchema = z.object({
  contentId: objectIdSchema,
});

export const listCompanyContentsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
    search: z.string().trim().max(200).optional(),
    contentType: z.enum(COMPANY_CONTENT_TYPES).optional(),
    status: z.enum(COMPANY_CONTENT_STATUS_VALUES).optional(),
    isDefault: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .optional()
      .transform((v) => {
        if (v === undefined) return undefined;
        if (typeof v === 'boolean') return v;
        return v === 'true';
      }),
    sortBy: z.enum(COMPANY_CONTENT_LIST_SORT_FIELDS).optional(),
    sort: z.enum(COMPANY_CONTENT_LIST_SORT_FIELDS).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    order: z.enum(['asc', 'desc']).optional(),
  })
  .transform((data) => ({
    page: data.page,
    perPage: data.perPage ?? data.limit,
    search: data.search,
    contentType: data.contentType,
    status: data.status,
    isDefault: data.isDefault,
    sortBy: data.sortBy ?? data.sort ?? 'sortOrder',
    direction: data.sortOrder ?? data.order ?? 'asc',
  }));

export type CreateCompanyContentInput = z.infer<typeof createCompanyContentSchema>;
export type UpdateCompanyContentInput = z.infer<typeof updateCompanyContentSchema>;