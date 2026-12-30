import type { Types } from 'mongoose';
import { BusinessContact } from '../business-contacts/business-contact.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { ENQUIRY_ERROR_CODES } from './enquiry.constants.js';
import type { BusinessContactSummary } from './enquiry.types.js';

const phoneNumberSchema = /^\+?[\d\s().-]{6,32}$/;

export async function loadActiveClientForEnquiry(clientId: string): Promise<BusinessContactSummary> {
  const objectId = assertValidObjectId(clientId, 'clientId');
  const doc = await BusinessContact.findById(objectId);
  if (!doc || doc.isDeleted || doc.status !== 'active') {
    throw new AppError(
      'Business contact not found or is not active.',
      400,
      ENQUIRY_ERROR_CODES.INVALID_CLIENT
    );
  }
  return {
    _id: doc._id,
    contactCode: doc.contactCode,
    contactName: doc.contactName,
    phoneNumber: doc.phoneNumber,
    email: doc.email,
    status: doc.status,
  };
}

export async function loadClientSummary(
  clientId: Types.ObjectId
): Promise<BusinessContactSummary | null> {
  const doc = await BusinessContact.findById(clientId).setOptions({ includeDeleted: true });
  if (!doc || doc.isDeleted) return null;
  return {
    _id: doc._id,
    contactCode: doc.contactCode,
    contactName: doc.contactName,
    phoneNumber: doc.phoneNumber,
    email: doc.email,
    status: doc.status,
  };
}

export function resolveClientSnapshotFromContact(contact: BusinessContactSummary): {
  clientId: Types.ObjectId;
  clientName: string;
  phoneNumber: string;
  email?: string;
} {
  return {
    clientId: contact._id,
    clientName: contact.contactName,
    phoneNumber: contact.phoneNumber,
    email: contact.email,
  };
}

export function resolveManualClientSnapshot(input: {
  clientName: string;
  phoneNumber: string;
  email?: string;
}): { clientName: string; phoneNumber: string; email?: string } {
  const clientName = input.clientName.trim();
  const phoneNumber = input.phoneNumber.trim();
  if (!clientName) {
    throw new AppError('Client name is required.', 400, ENQUIRY_ERROR_CODES.INVALID_CLIENT);
  }
  if (!phoneNumber || !phoneNumberSchema.test(phoneNumber)) {
    throw new AppError('Valid phone number is required.', 400, ENQUIRY_ERROR_CODES.INVALID_CLIENT);
  }
  return {
    clientName,
    phoneNumber,
    email: input.email?.trim() ? input.email.trim().toLowerCase() : undefined,
  };
}