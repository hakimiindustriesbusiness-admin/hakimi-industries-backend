export const QUOTATION_NUMBER_PREFIX = 'HK-QUO';
export const QUOTATION_COUNTER_KEY = 'quotation';
export const QUOTATION_PDF_TEMPLATE_VERSION = '1.0.0';
export const QUOTATION_SIGNED_URL_TTL_SECONDS = 900;

export const QUOTATION_STATUS_VALUES = [
  'draft',
  'sent',
  'accepted',
  'rejected',
  'expired',
  'cancelled',
] as const;
export type QuotationStatus = (typeof QUOTATION_STATUS_VALUES)[number];

export const QUOTATION_SUPPLY_TYPES = ['intra_state', 'inter_state'] as const;
export type QuotationSupplyType = (typeof QUOTATION_SUPPLY_TYPES)[number];

export const QUOTATION_ITEM_TYPES = ['catalog', 'manual'] as const;
export type QuotationItemType = (typeof QUOTATION_ITEM_TYPES)[number];

export const QUOTATION_DISCOUNT_TYPES = ['percentage', 'fixed'] as const;
export type QuotationDiscountType = (typeof QUOTATION_DISCOUNT_TYPES)[number];

export const QUOTATION_GST_TYPES = ['percentage', 'number'] as const;
export type QuotationGstType = (typeof QUOTATION_GST_TYPES)[number];

export const QUOTATION_PDF_STATUS_VALUES = ['pending', 'generated', 'failed', 'stale'] as const;
export type QuotationPdfStatus = (typeof QUOTATION_PDF_STATUS_VALUES)[number];

export const QUOTATION_DELIVERY_CHANNELS = ['whatsapp', 'email'] as const;
export type QuotationDeliveryChannel = (typeof QUOTATION_DELIVERY_CHANNELS)[number];

export const QUOTATION_DELIVERY_STATUS_VALUES = ['pending', 'sent', 'failed'] as const;
export type QuotationDeliveryStatus = (typeof QUOTATION_DELIVERY_STATUS_VALUES)[number];

export const QUOTATION_ERROR_CODES = {
  NOT_FOUND: 'QUOTATION_NOT_FOUND',
  NUMBER_GENERATION_FAILED: 'QUOTATION_NUMBER_GENERATION_FAILED',
  INVALID_CLIENT: 'QUOTATION_INVALID_CLIENT',
  INVALID_ENQUIRY: 'QUOTATION_INVALID_ENQUIRY',
  INVALID_PRODUCT: 'QUOTATION_INVALID_PRODUCT',
  INVALID_VARIANT: 'QUOTATION_INVALID_VARIANT',
  INVALID_PACKAGING: 'QUOTATION_INVALID_PACKAGING',
  INVALID_ITEM: 'QUOTATION_INVALID_ITEM',
  INVALID_DISCOUNT: 'QUOTATION_INVALID_DISCOUNT',
  INVALID_GST: 'QUOTATION_INVALID_GST',
  CALCULATION_FAILED: 'QUOTATION_CALCULATION_FAILED',
  PDF_NOT_GENERATED: 'QUOTATION_PDF_NOT_GENERATED',
  PDF_STALE: 'QUOTATION_PDF_STALE',
  PDF_GENERATION_FAILED: 'QUOTATION_PDF_GENERATION_FAILED',
  PDF_UPLOAD_FAILED: 'QUOTATION_PDF_UPLOAD_FAILED',
  DELIVERY_PROVIDER_NOT_CONFIGURED: 'QUOTATION_DELIVERY_PROVIDER_NOT_CONFIGURED',
  DELIVERY_FAILED: 'QUOTATION_DELIVERY_FAILED',
  INVALID_STATUS_TRANSITION: 'QUOTATION_INVALID_STATUS_TRANSITION',
  ALREADY_DELETED: 'QUOTATION_ALREADY_DELETED',
  PERMISSION_DENIED: 'QUOTATION_PERMISSION_DENIED',
  DUPLICATE_NUMBER: 'QUOTATION_DUPLICATE_NUMBER',
  NOT_EDITABLE: 'QUOTATION_NOT_EDITABLE',
  INVALID_EXPIRATION: 'QUOTATION_INVALID_EXPIRATION',
  DELIVERY_NOT_IMPLEMENTED: 'DELIVERY_NOT_IMPLEMENTED',
} as const;

export const QUOTATION_LIST_SORT_FIELDS = [
  'quotationNumber',
  'quotationDate',
  'customerName',
  'grandTotal',
  'status',
  'createdAt',
  'updatedAt',
] as const;
export type QuotationListSortField = (typeof QUOTATION_LIST_SORT_FIELDS)[number];