export const PRODUCT_SPECIFICATION_ERROR_CODES = {
  NOT_FOUND: 'PRODUCT_SPECIFICATION_NOT_FOUND',
  DUPLICATE_SUBCATEGORY: 'PRODUCT_SPECIFICATION_DUPLICATE_SUBCATEGORY',
  INVALID_CATEGORY: 'PRODUCT_SPECIFICATION_INVALID_CATEGORY',
  INVALID_SUBCATEGORY: 'PRODUCT_SPECIFICATION_INVALID_SUBCATEGORY',
  CATEGORY_MISMATCH: 'PRODUCT_SPECIFICATION_CATEGORY_MISMATCH',
  INVALID_ATTRIBUTES: 'PRODUCT_SPECIFICATION_INVALID_ATTRIBUTES',
} as const;

export const SPECIFICATION_STATUS_VALUES = ['active', 'inactive'] as const;
export type SpecificationStatus = (typeof SPECIFICATION_STATUS_VALUES)[number];

export const ATTRIBUTE_TYPE_VALUES = [
  'text',
  'number',
  'select',
  'multiselect',
  'boolean',
  'textarea',
] as const;
export type AttributeType = (typeof ATTRIBUTE_TYPE_VALUES)[number];

export const OPTION_FIELD_TYPES = new Set<AttributeType>(['select', 'multiselect']);
export const UNIT_FIELD_TYPES = new Set<AttributeType>(['number']);
export const PLACEHOLDER_FIELD_TYPES = new Set<AttributeType>(['text', 'textarea', 'number']);
export const MIN_MAX_FIELD_TYPES = new Set<AttributeType>(['number']);
export const MIN_MAX_LENGTH_FIELD_TYPES = new Set<AttributeType>(['text', 'textarea']);

/** Max stored string length for text/textarea attributes (validation cap). */
export const ATTRIBUTE_TEXT_MAX_LENGTH = 10_000;