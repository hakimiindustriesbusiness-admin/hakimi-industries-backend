import type { EnquiryDocument } from './enquiry.model.js';
import type { AdminEnquiry, BusinessContactSummary } from './enquiry.types.js';

export function toAdminEnquiry(
  doc: EnquiryDocument,
  client: BusinessContactSummary | null
): AdminEnquiry {
  return {
    _id: doc._id,
    enquiryNumber: doc.enquiryNumber,
    enquiryDate: doc.enquiryDate,
    clientId: doc.clientId,
    client: client ?? (doc.clientId ? null : undefined),
    clientName: doc.clientName,
    phoneNumber: doc.phoneNumber,
    email: doc.email,
    source: doc.source,
    products: doc.products,
    originalMessage: doc.originalMessage,
    attachments: doc.attachments,
    internalNotes: doc.internalNotes,
    status: doc.status,
    purchaseStatus: doc.purchaseStatus,
    purchaseStatusUpdatedAt: doc.purchaseStatusUpdatedAt,
    purchaseStatusUpdatedBy: doc.purchaseStatusUpdatedBy,
    isDeleted: doc.isDeleted,
    createdBy: doc.createdBy,
    updatedBy: doc.updatedBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}