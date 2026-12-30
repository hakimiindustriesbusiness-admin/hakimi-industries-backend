export const BUSINESS_CONTACT_STATUS_VALUES = ['active', 'inactive'] as const;
export type BusinessContactStatus = (typeof BUSINESS_CONTACT_STATUS_VALUES)[number];

export const BUSINESS_CONTACT_CODE_PREFIX = 'HK-BC';

export const BUSINESS_CONTACT_ERROR_CODES = {
  NOT_FOUND: 'BUSINESS_CONTACT_NOT_FOUND',
  DUPLICATE_CODE: 'BUSINESS_CONTACT_DUPLICATE_CODE',
  INVALID_CATEGORY: 'BUSINESS_CONTACT_INVALID_CATEGORY',
  INACTIVE_CATEGORY: 'BUSINESS_CONTACT_INACTIVE_CATEGORY',
  REFERENCED: 'BUSINESS_CONTACT_REFERENCED',
} as const;

export const BUSINESS_CONTACT_LIST_SORT_FIELDS = [
  'contactName',
  'contactCode',
  'phoneNumber',
  'email',
  'status',
  'createdAt',
  'updatedAt',
] as const;

export type BusinessContactListSortField = (typeof BUSINESS_CONTACT_LIST_SORT_FIELDS)[number];