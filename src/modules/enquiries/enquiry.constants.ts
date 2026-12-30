export const ENQUIRY_SOURCE_VALUES = [
  'whatsapp',
  'website',
  'instagram',
  'facebook',
  'email',
  'phone',
  'walk_in',
  'referral',
  'trade_exhibition',
  'other',
] as const;
export type EnquirySource = (typeof ENQUIRY_SOURCE_VALUES)[number];

/** Normalize API input (including UI aliases) to a stored enquiry source. */
export function normalizeEnquirySource(raw: string): EnquirySource | null {
  const key = raw.trim().toLowerCase().replace(/-/g, '_').replace(/\s+/g, '_');
  if ((ENQUIRY_SOURCE_VALUES as readonly string[]).includes(key)) {
    return key as EnquirySource;
  }
  const aliases: Record<string, EnquirySource> = {
    phone_call: 'phone',
  };
  return aliases[key] ?? null;
}

export const ENQUIRY_STATUS_VALUES = ['new', 'in_progress', 'quotation_created', 'closed'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUS_VALUES)[number];

export const ENQUIRY_PURCHASE_STATUS_VALUES = ['pending', 'purchased', 'not_purchased'] as const;
export type EnquiryPurchaseStatus = (typeof ENQUIRY_PURCHASE_STATUS_VALUES)[number];

export const ENQUIRY_REQUIREMENT_TYPE_VALUES = ['catalog', 'free_text'] as const;
export type EnquiryRequirementType = (typeof ENQUIRY_REQUIREMENT_TYPE_VALUES)[number];

export const ENQUIRY_NUMBER_PREFIX = 'HK-ENQ';
export const ENQUIRY_MEDIA_MODULE = 'enquiries';

export const ENQUIRY_ERROR_CODES = {
  NOT_FOUND: 'ENQUIRY_NOT_FOUND',
  DUPLICATE_NUMBER: 'ENQUIRY_DUPLICATE_NUMBER',
  INVALID_CLIENT: 'ENQUIRY_INVALID_CLIENT',
  INVALID_SOURCE: 'ENQUIRY_INVALID_SOURCE',
  INVALID_PRODUCT_LINE: 'ENQUIRY_INVALID_PRODUCT_LINE',
  INVALID_ATTACHMENT: 'ENQUIRY_INVALID_ATTACHMENT',
  ATTACHMENT_NOT_FOUND: 'ENQUIRY_ATTACHMENT_NOT_FOUND',
  NOTE_NOT_FOUND: 'ENQUIRY_NOTE_NOT_FOUND',
} as const;

export const ENQUIRY_LIST_SORT_FIELDS = [
  'enquiryNumber',
  'enquiryDate',
  'clientName',
  'source',
  'status',
  'purchaseStatus',
  'createdAt',
  'updatedAt',
] as const;

export type EnquiryListSortField = (typeof ENQUIRY_LIST_SORT_FIELDS)[number];