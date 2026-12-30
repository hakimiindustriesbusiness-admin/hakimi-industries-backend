export const COMPANY_CONTENT_TYPES = ['terms_conditions', 'privacy_policy'] as const;
export type CompanyContentType = (typeof COMPANY_CONTENT_TYPES)[number];

export const COMPANY_CONTENT_MODULE_TYPES = ['quotation', 'order', 'invoice', 'general'] as const;
export type CompanyContentModuleType = (typeof COMPANY_CONTENT_MODULE_TYPES)[number];

export const COMPANY_CONTENT_STATUS_VALUES = ['active', 'inactive'] as const;
export type CompanyContentStatus = (typeof COMPANY_CONTENT_STATUS_VALUES)[number];

export const COMPANY_CONTENT_LIST_SORT_FIELDS = [
  'title',
  'contentType',
  'status',
  'sortOrder',
  'createdAt',
  'updatedAt',
] as const;
export type CompanyContentListSortField = (typeof COMPANY_CONTENT_LIST_SORT_FIELDS)[number];

export const COMPANY_CONTENT_ERROR_CODES = {
  NOT_FOUND: 'COMPANY_CONTENT_NOT_FOUND',
  DUPLICATE_TITLE: 'COMPANY_CONTENT_DUPLICATE_TITLE',
  INVALID_CONTENT_TYPE: 'COMPANY_CONTENT_INVALID_TYPE',
  INVALID_STRUCTURE: 'COMPANY_CONTENT_INVALID_STRUCTURE',
  INVALID_MODULE_TYPE: 'COMPANY_CONTENT_INVALID_MODULE',
  INVALID_DEFAULT: 'COMPANY_CONTENT_INVALID_DEFAULT',
  INACTIVE_CONTENT: 'COMPANY_CONTENT_INACTIVE',
  PRIVACY_NOT_FOUND: 'COMPANY_CONTENT_PRIVACY_NOT_FOUND',
  TERMS_NOT_FOUND: 'COMPANY_CONTENT_TERMS_NOT_FOUND',
} as const;