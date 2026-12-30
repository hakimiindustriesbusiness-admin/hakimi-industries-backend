import type { Types } from 'mongoose';
import type {
  EnquiryPurchaseStatus,
  EnquiryRequirementType,
  EnquirySource,
  EnquiryStatus,
} from './enquiry.constants.js';

export interface EnquiryProductLine {
  _id: Types.ObjectId;
  requirementType: EnquiryRequirementType;
  categoryId?: Types.ObjectId;
  subcategoryId?: Types.ObjectId;
  productId?: Types.ObjectId;
  variantId?: Types.ObjectId;
  packagingId?: Types.ObjectId;
  categoryName?: string;
  subcategoryName?: string;
  productName?: string;
  variantName?: string;
  packagingName?: string;
  requestedQuantity?: number;
  requirementDescription?: string;
}

export interface EnquiryAttachment {
  _id: Types.ObjectId;
  fileName: string;
  fileUrl: string;
  fileKey: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: Date;
  uploadedBy: Types.ObjectId;
}

export interface EnquiryInternalNote {
  _id: Types.ObjectId;
  message: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

export interface BusinessContactSummary {
  _id: Types.ObjectId;
  contactCode: string;
  contactName: string;
  phoneNumber: string;
  email?: string;
  status: string;
}

export interface AdminEnquiry {
  _id: Types.ObjectId;
  enquiryNumber: string;
  enquiryDate: Date;
  clientId?: Types.ObjectId;
  client?: BusinessContactSummary | null;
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

export interface EnquiryStatistics {
  totalEnquiries: number;
  newEnquiries: number;
  inProgressEnquiries: number;
  closedEnquiries: number;
  pendingPurchase: number;
  purchased: number;
  notPurchased: number;
  purchaseConversionRate: number;
}