import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { postalAddressSchema } from '../../shared/schemas/address.schema.js';
import {
  QUOTATION_DELIVERY_CHANNELS,
  QUOTATION_DELIVERY_STATUS_VALUES,
  QUOTATION_DISCOUNT_TYPES,
  QUOTATION_GST_TYPES,
  QUOTATION_ITEM_TYPES,
  QUOTATION_PDF_STATUS_VALUES,
  QUOTATION_STATUS_VALUES,
  QUOTATION_SUPPLY_TYPES,
} from './quotation.constants.js';
import type {
  OperationalPrivacyPolicySnapshot,
  OperationalTermsSnapshot,
} from '../company-contents/company-content.types.js';
import type {
  QuotationClientSnapshot,
  QuotationDeliveryRecord,
  QuotationLineItem,
  QuotationPdfMeta,
  QuotationPdfVersion,
} from './quotation.types.js';

export interface IQuotation {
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
  supplyType: (typeof QUOTATION_SUPPLY_TYPES)[number];
  items: QuotationLineItem[];
  subtotal: number;
  discountTotal: number;
  taxableAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  gstTotal: number;
  roundingAdjustment: number;
  grandTotal: number;
  termsAndConditions: OperationalTermsSnapshot | null;
  privacyPolicy: OperationalPrivacyPolicySnapshot | null;
  customerNotes: string | null;
  internalNotes: string | null;
  status: (typeof QUOTATION_STATUS_VALUES)[number];
  pdf: QuotationPdfMeta;
  pdfVersions: QuotationPdfVersion[];
  deliveryHistory: QuotationDeliveryRecord[];
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type QuotationDocument = IQuotation & Document<Types.ObjectId>;

const clientSnapshotSchema = new Schema<QuotationClientSnapshot>(
  {
    contactName: { type: String, required: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: null },
    gstin: { type: String, trim: true, uppercase: true, default: null },
    billingAddress: { type: postalAddressSchema, required: true },
    shippingAddress: { type: postalAddressSchema, required: true },
  },
  { _id: false }
);

const lineItemSchema = new Schema<QuotationLineItem>(
  {
    itemType: { type: String, enum: QUOTATION_ITEM_TYPES, required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    subcategoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant', default: null },
    packagingId: { type: Schema.Types.ObjectId, ref: 'ProductPackaging', default: null },
    categoryName: { type: String, default: null },
    subcategoryName: { type: String, default: null },
    productName: { type: String, required: true, trim: true },
    variantName: { type: String, default: null },
    packagingName: { type: String, default: null },
    description: { type: String, default: null },
    quantity: { type: Number, required: true, min: 0.0001 },
    unit: { type: String, required: true, trim: true },
    standardPrice: { type: Number, default: null },
    unitPrice: { type: Number, required: true, min: 0 },
    discountType: { type: String, enum: [...QUOTATION_DISCOUNT_TYPES, null], default: null },
    discountValue: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, required: true, min: 0 },
    hsnCode: { type: String, default: null },
    gstApplicable: { type: Boolean, required: true },
    gstType: { type: String, enum: [...QUOTATION_GST_TYPES, null], default: null },
    gstValue: { type: Number, default: 0, min: 0 },
    priceIncludesGst: { type: Boolean, required: true },
    taxableAmount: { type: Number, required: true, min: 0 },
    gstAmount: { type: Number, required: true, min: 0 },
    cgstRate: { type: Number, required: true, min: 0 },
    cgstAmount: { type: Number, required: true, min: 0 },
    sgstRate: { type: Number, required: true, min: 0 },
    sgstAmount: { type: Number, required: true, min: 0 },
    igstRate: { type: Number, required: true, min: 0 },
    igstAmount: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const pdfMetaSchema = new Schema<QuotationPdfMeta>(
  {
    currentVersion: { type: Number, default: 0 },
    storageKey: { type: String, default: '' },
    fileName: { type: String, default: '' },
    generatedAt: { type: Date, default: null },
    templateVersion: { type: String, default: '' },
    status: { type: String, enum: QUOTATION_PDF_STATUS_VALUES, default: 'pending' },
    sourceUpdatedAt: { type: Date, default: null },
    contentHash: { type: String, default: null },
  },
  { _id: false }
);

const pdfVersionSchema = new Schema<QuotationPdfVersion>(
  {
    version: { type: Number, required: true },
    storageKey: { type: String, required: true },
    fileName: { type: String, required: true },
    generatedAt: { type: Date, required: true },
    templateVersion: { type: String, required: true },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, default: null },
    createdAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: true }
);

const quotationTermSnapshotLineSchema = new Schema(
  {
    line: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const quotationTermsSnapshotSchema = new Schema<OperationalTermsSnapshot>(
  {
    templateId: { type: Schema.Types.ObjectId, ref: 'CompanyContent', default: null },
    templateName: { type: String, default: null, trim: true },
    terms: { type: [quotationTermSnapshotLineSchema], default: [] },
  },
  { _id: false }
);

const quotationPrivacyPolicyLineSchema = new Schema(
  {
    line: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const quotationPrivacyPolicySnapshotSchema = new Schema<OperationalPrivacyPolicySnapshot>(
  {
    templateId: { type: Schema.Types.ObjectId, ref: 'CompanyContent', default: null },
    templateName: { type: String, default: null, trim: true },
    description: { type: String, default: null },
    policies: { type: [quotationPrivacyPolicyLineSchema], default: [] },
  },
  { _id: false }
);

const deliverySchema = new Schema<QuotationDeliveryRecord>(
  {
    channel: { type: String, enum: QUOTATION_DELIVERY_CHANNELS, required: true },
    recipient: { type: String, required: true, trim: true },
    message: { type: String, default: null },
    subject: { type: String, default: null },
    status: { type: String, enum: QUOTATION_DELIVERY_STATUS_VALUES, required: true },
    pdfVersion: { type: Number, required: true },
    pdfStorageKey: { type: String, required: true },
    pdfUrl: { type: String, default: null },
    sentAt: { type: Date, default: null },
    errorMessage: { type: String, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: true }
);

const quotationSchema = new Schema<QuotationDocument>(
  {
    quotationNumber: { type: String, required: true, trim: true, uppercase: true },
    enquiryId: { type: Schema.Types.ObjectId, ref: 'Enquiry', default: null, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'BusinessContact', required: true, index: true },
    quotationDate: { type: Date, required: true, index: true },
    expirationDate: { type: Date, default: null, index: true },
    includeExpirationDateInPdf: { type: Boolean, default: false },
    currency: { type: String, default: 'INR', trim: true, uppercase: true },
    clientSnapshot: { type: clientSnapshotSchema, required: true },
    placeOfSupplyState: { type: String, required: true, trim: true },
    placeOfSupplyStateCode: { type: String, required: true, trim: true },
    supplyType: { type: String, enum: QUOTATION_SUPPLY_TYPES, required: true },
    items: { type: [lineItemSchema], required: true },
    subtotal: { type: Number, required: true },
    discountTotal: { type: Number, required: true },
    taxableAmount: { type: Number, required: true },
    cgstTotal: { type: Number, required: true },
    sgstTotal: { type: Number, required: true },
    igstTotal: { type: Number, required: true },
    gstTotal: { type: Number, required: true },
    roundingAdjustment: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    termsAndConditions: { type: quotationTermsSnapshotSchema, default: null },
    privacyPolicy: { type: quotationPrivacyPolicySnapshotSchema, default: null },
    customerNotes: { type: String, default: null },
    internalNotes: { type: String, default: null },
    status: { type: String, enum: QUOTATION_STATUS_VALUES, default: 'draft', index: true },
    pdf: { type: pdfMetaSchema, required: true, default: () => ({}) },
    pdfVersions: { type: [pdfVersionSchema], default: [] },
    deliveryHistory: { type: [deliverySchema], default: [] },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, collection: 'product_quotations' }
);

quotationSchema.index({ quotationNumber: 1 }, { unique: true });
quotationSchema.index({ clientId: 1, createdAt: -1 });
quotationSchema.index({ status: 1, isDeleted: 1 });
quotationSchema.index({ createdAt: -1 });

quotationSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const Quotation = mongoose.model<QuotationDocument>('Quotation', quotationSchema);