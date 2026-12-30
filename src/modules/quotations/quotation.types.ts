import type { Types } from 'mongoose';
import type { PostalAddressFields } from '../../shared/schemas/address.schema.js';
import type {
  OperationalPrivacyPolicySnapshot,
  OperationalTermsSnapshot,
} from '../company-contents/company-content.types.js';
import type {
  QuotationDeliveryChannel,
  QuotationDeliveryStatus,
  QuotationDiscountType,
  QuotationGstType,
  QuotationItemType,
  QuotationPdfStatus,
  QuotationStatus,
  QuotationSupplyType,
} from './quotation.constants.js';

export interface QuotationClientSnapshot {
  contactName: string;
  phoneNumber: string;
  email: string | null;
  gstin: string | null;
  billingAddress: PostalAddressFields;
  shippingAddress: PostalAddressFields;
}

export interface QuotationLineItem {
  _id: Types.ObjectId;
  itemType: QuotationItemType;
  categoryId: Types.ObjectId | null;
  subcategoryId: Types.ObjectId | null;
  productId: Types.ObjectId | null;
  variantId: Types.ObjectId | null;
  packagingId: Types.ObjectId | null;
  categoryName: string | null;
  subcategoryName: string | null;
  productName: string;
  variantName: string | null;
  packagingName: string | null;
  description: string | null;
  quantity: number;
  unit: string;
  standardPrice: number | null;
  unitPrice: number;
  discountType: QuotationDiscountType | null;
  discountValue: number;
  discountAmount: number;
  hsnCode: string | null;
  gstApplicable: boolean;
  gstType: QuotationGstType | null;
  gstValue: number;
  priceIncludesGst: boolean;
  taxableAmount: number;
  gstAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  lineTotal: number;
}

export interface QuotationPdfMeta {
  currentVersion: number;
  storageKey: string;
  fileName: string;
  generatedAt: Date | null;
  templateVersion: string;
  status: QuotationPdfStatus;
  sourceUpdatedAt: Date | null;
  contentHash: string | null;
}

export interface QuotationPdfVersion {
  version: number;
  storageKey: string;
  fileName: string;
  generatedAt: Date;
  templateVersion: string;
  generatedBy: Types.ObjectId;
  reason: string | null;
  createdAt: Date;
}

export interface QuotationDeliveryRecord {
  channel: QuotationDeliveryChannel;
  recipient: string;
  message: string | null;
  subject: string | null;
  status: QuotationDeliveryStatus;
  pdfVersion: number;
  pdfStorageKey: string;
  pdfUrl: string | null;
  sentAt: Date | null;
  errorMessage: string | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

export interface QuotationTotals {
  subtotal: number;
  discountTotal: number;
  taxableAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  gstTotal: number;
  roundingAdjustment: number;
  grandTotal: number;
}

export interface AdminQuotation extends QuotationTotals {
  _id: Types.ObjectId;
  quotationNumber: string;
  enquiryId: Types.ObjectId | null;
  clientId: Types.ObjectId;
  quotationDate: Date;
  expirationDate: Date | null;
  includeExpirationDateInPdf: boolean;
  currency: string;
  clientSnapshot: QuotationClientSnapshot;
  placeOfSupplyState: string;
  placeOfSupplyStateCode: string;
  supplyType: QuotationSupplyType;
  items: QuotationLineItem[];
  termsAndConditions: OperationalTermsSnapshot | null;
  privacyPolicy: OperationalPrivacyPolicySnapshot | null;
  customerNotes: string | null;
  internalNotes: string | null;
  status: QuotationStatus;
  pdf: QuotationPdfMeta;
  pdfVersions: QuotationPdfVersion[];
  deliveryHistory: QuotationDeliveryRecord[];
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type QuotationLineInput = {
  itemType: QuotationItemType;
  categoryId?: string;
  subcategoryId?: string;
  productId?: string;
  variantId?: string;
  packagingId?: string;
  productName?: string;
  description?: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  discountType?: QuotationDiscountType | null;
  discountValue?: number;
  priceIncludesGst?: boolean;
  hsnCode?: string | null;
  gstApplicable?: boolean;
  gstType?: QuotationGstType | null;
  gstValue?: number;
};