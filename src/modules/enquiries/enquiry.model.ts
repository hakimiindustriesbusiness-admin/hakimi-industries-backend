import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ENQUIRY_PURCHASE_STATUS_VALUES,
  ENQUIRY_REQUIREMENT_TYPE_VALUES,
  ENQUIRY_SOURCE_VALUES,
  ENQUIRY_STATUS_VALUES,
  type EnquiryPurchaseStatus,
  type EnquirySource,
  type EnquiryStatus,
} from './enquiry.constants.js';
import type { EnquiryAttachment, EnquiryInternalNote, EnquiryProductLine } from './enquiry.types.js';

export interface IEnquiry {
  enquiryNumber: string;
  enquiryDate: Date;
  clientId?: Types.ObjectId;
  clientName: string;
  phoneNumber: string;
  email?: string;
  source: EnquirySource;
  products: EnquiryProductLine[];
  originalMessage?: string;
  attachments: EnquiryAttachment[];
  internalNotes: EnquiryInternalNote[];
  status: EnquiryStatus;
  purchaseStatus: EnquiryPurchaseStatus;
  purchaseStatusUpdatedAt?: Date;
  purchaseStatusUpdatedBy?: Types.ObjectId;
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type EnquiryDocument = IEnquiry & Document<Types.ObjectId>;

const productLineSchema = new Schema<EnquiryProductLine>(
  {
    requirementType: { type: String, enum: ENQUIRY_REQUIREMENT_TYPE_VALUES, required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category' },
    subcategoryId: { type: Schema.Types.ObjectId, ref: 'Category' },
    productId: { type: Schema.Types.ObjectId, ref: 'Product' },
    variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant' },
    packagingId: { type: Schema.Types.ObjectId, ref: 'ProductPackaging' },
    categoryName: { type: String, trim: true },
    subcategoryName: { type: String, trim: true },
    productName: { type: String, trim: true },
    variantName: { type: String, trim: true },
    packagingName: { type: String, trim: true },
    requestedQuantity: { type: Number, min: 0 },
    requirementDescription: { type: String, trim: true, maxlength: 5000 },
  },
  { _id: true }
);

const attachmentSchema = new Schema<EnquiryAttachment>(
  {
    fileName: { type: String, required: true, trim: true },
    fileUrl: { type: String, required: true, trim: true },
    fileKey: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    fileSize: { type: Number, required: true, min: 1 },
    uploadedAt: { type: Date, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { _id: true }
);

const noteSchema = new Schema<EnquiryInternalNote>(
  {
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: true }
);

const enquirySchema = new Schema<EnquiryDocument>(
  {
    enquiryNumber: { type: String, required: true, trim: true, uppercase: true },
    enquiryDate: { type: Date, required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'BusinessContact', index: true },
    clientName: { type: String, required: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    source: { type: String, enum: ENQUIRY_SOURCE_VALUES, required: true, index: true },
    products: { type: [productLineSchema], default: [] },
    originalMessage: { type: String, trim: true, maxlength: 10000 },
    attachments: { type: [attachmentSchema], default: [] },
    internalNotes: { type: [noteSchema], default: [] },
    status: { type: String, enum: ENQUIRY_STATUS_VALUES, default: 'new', index: true },
    purchaseStatus: {
      type: String,
      enum: ENQUIRY_PURCHASE_STATUS_VALUES,
      default: 'pending',
      index: true,
    },
    purchaseStatusUpdatedAt: { type: Date },
    purchaseStatusUpdatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'enquiries' }
);

enquirySchema.index({ enquiryNumber: 1 }, { unique: true });
enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ 'products.categoryId': 1 });
enquirySchema.index({ 'products.subcategoryId': 1 });

enquirySchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const Enquiry = mongoose.model<EnquiryDocument>('Enquiry', enquirySchema);