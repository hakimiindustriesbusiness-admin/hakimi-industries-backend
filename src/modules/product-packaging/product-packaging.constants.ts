export const PACKAGING_STATUS_VALUES = ['active', 'inactive'] as const;
export type PackagingStatus = (typeof PACKAGING_STATUS_VALUES)[number];

export const PACKAGING_TYPES = [
  'Packet',
  'Bag',
  'Box',
  'Carton',
  'Pouch',
  'Drum',
  'Bucket',
  'Bundle',
  'Other',
] as const;
export type PackagingType = (typeof PACKAGING_TYPES)[number];

export const PACKAGING_UNITS = [
  'kg',
  'gram',
  'pieces',
  'dozen',
  'meter',
  'litre',
  'roll',
  'set',
  'other',
] as const;
export type PackagingUnit = (typeof PACKAGING_UNITS)[number];

export const PACKAGING_MEDIA_MODULE = 'product-packaging';

export const PRODUCT_PACKAGING_ERROR_CODES = {
  NOT_FOUND: 'PRODUCT_PACKAGING_NOT_FOUND',
  DUPLICATE_OPTION: 'PRODUCT_PACKAGING_DUPLICATE_OPTION',
  INVALID_TYPE: 'PRODUCT_PACKAGING_INVALID_TYPE',
  INVALID_UNIT: 'PRODUCT_PACKAGING_INVALID_UNIT',
  INVALID_IMAGE: 'PRODUCT_PACKAGING_INVALID_IMAGE',
  IMMUTABLE_CODE: 'PRODUCT_PACKAGING_IMMUTABLE_CODE',
  LOCKED: 'PRODUCT_PACKAGING_LOCKED',
} as const;