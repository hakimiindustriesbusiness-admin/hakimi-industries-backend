import { z } from 'zod';
import { MAX_PER_PAGE } from '../../shared/constants.js';
import {
  PACKAGING_STATUS_VALUES,
  PACKAGING_TYPES,
  PACKAGING_UNITS,
} from './product-packaging.constants.js';
import { isProductPackagingMediaObjectKey } from './product-packaging.image.js';
import { isAllowedMediaObjectKey } from '../storage/media.module.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const packagingImageFieldsSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(1)
      .refine((v) => isAllowedMediaObjectKey(v) && isProductPackagingMediaObjectKey(v), {
        message: 'Image key must be from POST /media/upload with module product-packaging.',
      }),
    url: z.string().trim().url(),
    alt: z.string().trim().min(1).max(200).optional(),
  })
  .strict();

type ImageFields = z.infer<typeof packagingImageFieldsSchema>;

function requirePackagingImage(
  data: { packagingImage?: ImageFields; image?: ImageFields },
  ctx: z.RefinementCtx,
  fallbackAlt: string
): { key: string; url: string; alt: string } | null {
  const raw = data.packagingImage ?? data.image;
  if (!raw) {
    ctx.addIssue({
      code: 'custom',
      message: 'Either packagingImage or image is required.',
      path: ['image'],
    });
    return null;
  }

  const parsed = packagingImageFieldsSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      ctx.addIssue({
        ...issue,
        path: ['image', ...(issue.path ?? [])],
      });
    }
    return null;
  }

  return {
    key: parsed.data.key,
    url: parsed.data.url,
    alt: parsed.data.alt?.trim() || fallbackAlt,
  };
}

const packagingTypeSchema = z.enum(PACKAGING_TYPES);
const packagingUnitSchema = z.enum(PACKAGING_UNITS);

export const createProductPackagingSchema = z
  .object({
    packagingOption: z.string().trim().min(1).max(200),
    packagingType: packagingTypeSchema,
    customPackagingType: z.string().trim().min(1).max(100).optional(),
    quantity: z.coerce.number().positive(),
    unit: packagingUnitSchema,
    customUnit: z.string().trim().min(1).max(32).optional(),
    packagingImage: packagingImageFieldsSchema.optional(),
    /** Alias accepted from admin UI */
    image: packagingImageFieldsSchema.optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(PACKAGING_STATUS_VALUES).optional().default('active'),
    showOnClient: z.boolean().optional().default(false),
    isStandard: z.boolean().optional().default(false),
    packagingCode: z.string().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    requirePackagingImage(data, ctx, data.packagingOption.trim() || 'Packaging image');
  })
  .transform((data) => {
    const packagingImage = (data.packagingImage ?? data.image)!;
    return {
      packagingOption: data.packagingOption,
      packagingType: data.packagingType,
      customPackagingType: data.customPackagingType,
      quantity: data.quantity,
      unit: data.unit,
      customUnit: data.customUnit,
      packagingImage: {
        key: packagingImage.key,
        url: packagingImage.url,
        alt: packagingImage.alt?.trim() || data.packagingOption.trim() || 'Packaging image',
      },
      sortOrder: data.sortOrder,
      status: data.status ?? 'active',
      showOnClient: data.showOnClient ?? false,
      isStandard: data.isStandard ?? false,
    };
  });

export const updateProductPackagingSchema = z
  .object({
    packagingOption: z.string().trim().min(1).max(200).optional(),
    packagingType: packagingTypeSchema.optional(),
    customPackagingType: z.string().trim().min(1).max(100).optional(),
    quantity: z.coerce.number().positive().optional(),
    unit: packagingUnitSchema.optional(),
    customUnit: z.string().trim().min(1).max(32).optional(),
    packagingImage: packagingImageFieldsSchema.optional(),
    image: packagingImageFieldsSchema.optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(PACKAGING_STATUS_VALUES).optional(),
    showOnClient: z.boolean().optional(),
    isStandard: z.boolean().optional(),
    packagingCode: z.string().optional(),
  })
  .strict()
  .transform((data) => {
    const rawImage = data.packagingImage ?? data.image;
    const fallbackAlt = data.packagingOption?.trim() || 'Packaging image';
    return {
      packagingOption: data.packagingOption,
      packagingType: data.packagingType,
      customPackagingType: data.customPackagingType,
      quantity: data.quantity,
      unit: data.unit,
      customUnit: data.customUnit,
      packagingImage: rawImage
        ? {
            key: rawImage.key,
            url: rawImage.url,
            alt: rawImage.alt?.trim() || fallbackAlt,
          }
        : undefined,
      sortOrder: data.sortOrder,
      status: data.status,
      showOnClient: data.showOnClient,
      isStandard: data.isStandard,
    };
  });

export const packagingShowOnClientSchema = z
  .object({
    showOnClient: z.boolean(),
  })
  .strict();

export const packagingStatusSchema = z
  .object({
    status: z.enum(PACKAGING_STATUS_VALUES),
  })
  .strict();

export const packagingIdParamSchema = z.object({
  id: objectIdSchema,
});

export const listProductPackagingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  perPage: z.coerce.number().int().min(1).max(MAX_PER_PAGE).optional(),
  search: z.string().trim().max(200).optional(),
  packagingType: packagingTypeSchema.optional(),
  unit: packagingUnitSchema.optional(),
  status: z.enum(PACKAGING_STATUS_VALUES).optional(),
  showOnClient: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (typeof v === 'boolean') return v;
      return v === 'true';
    }),
});

export type CreateProductPackagingInput = z.infer<typeof createProductPackagingSchema>;
export type UpdateProductPackagingInput = z.infer<typeof updateProductPackagingSchema>;