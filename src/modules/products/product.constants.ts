export const PRODUCT_ERROR_CODES = {
  NOT_FOUND: 'PRODUCT_NOT_FOUND',
  DUPLICATE_SLUG: 'PRODUCT_DUPLICATE_SLUG',
  DUPLICATE_CODE: 'PRODUCT_DUPLICATE_PRODUCT_CODE',
  INVALID_CATEGORY: 'PRODUCT_INVALID_CATEGORY',
  INVALID_SUBCATEGORY: 'PRODUCT_INVALID_SUBCATEGORY',
  CATEGORY_MISMATCH: 'PRODUCT_CATEGORY_MISMATCH',
  INVALID_IMAGE: 'PRODUCT_INVALID_IMAGE',
  HAS_PRODUCTS: 'CATEGORY_HAS_PRODUCTS',
} as const;

export const PRODUCT_STATUS_VALUES = ['active', 'inactive'] as const;

export type ProductStatus = (typeof PRODUCT_STATUS_VALUES)[number];

export const PRODUCT_GST_TYPE_VALUES = ['percentage', 'number'] as const;

export type ProductGstType = (typeof PRODUCT_GST_TYPE_VALUES)[number];

/** Default tax profile applied to legacy products during migration. */
export const PRODUCT_DEFAULT_HSN_CODE = '73181500';
export const PRODUCT_DEFAULT_GST_VALUE = 18;