export const BUSINESS_CATEGORY_STATUS_VALUES = ['active', 'inactive'] as const;
export type BusinessCategoryStatus = (typeof BUSINESS_CATEGORY_STATUS_VALUES)[number];

export const BUSINESS_CATEGORY_CODE_PREFIX = 'HK-BCAT';

export const BUSINESS_CATEGORY_ERROR_CODES = {
  NOT_FOUND: 'BUSINESS_CATEGORY_NOT_FOUND',
  DUPLICATE_NAME: 'BUSINESS_CATEGORY_DUPLICATE_NAME',
  DUPLICATE_CODE: 'BUSINESS_CATEGORY_DUPLICATE_CODE',
  REFERENCED: 'BUSINESS_CATEGORY_REFERENCED',
  INVALID_STATUS: 'BUSINESS_CATEGORY_INVALID_STATUS',
} as const;

export const BUSINESS_CATEGORY_LIST_SORT_FIELDS = [
  'name',
  'categoryCode',
  'sortOrder',
  'createdAt',
  'updatedAt',
  'status',
] as const;

export type BusinessCategoryListSortField = (typeof BUSINESS_CATEGORY_LIST_SORT_FIELDS)[number];