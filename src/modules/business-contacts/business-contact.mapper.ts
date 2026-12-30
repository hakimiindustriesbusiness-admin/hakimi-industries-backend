import type { BusinessContactDocument } from './business-contact.model.js';
import type {
  AdminBusinessContact,
  BusinessCategorySummary,
  BusinessContactPickerOption,
} from './business-contact.types.js';

export function toAdminBusinessContact(
  doc: BusinessContactDocument,
  businessCategory: BusinessCategorySummary
): AdminBusinessContact {
  return {
    _id: doc._id,
    contactCode: doc.contactCode,
    contactName: doc.contactName,
    phoneNumber: doc.phoneNumber,
    email: doc.email,
    businessCategoryId: doc.businessCategoryId,
    businessCategory,
    status: doc.status,
    isDeleted: doc.isDeleted,
    createdBy: doc.createdBy,
    updatedBy: doc.updatedBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function toBusinessContactPickerOption(
  contact: AdminBusinessContact
): BusinessContactPickerOption {
  return {
    _id: contact._id,
    contactCode: contact.contactCode,
    contactName: contact.contactName,
    phoneNumber: contact.phoneNumber,
    email: contact.email,
    businessCategoryId: contact.businessCategoryId,
    businessCategory: contact.businessCategory,
    status: contact.status,
  };
}