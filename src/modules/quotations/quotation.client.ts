import { BusinessContact } from '../business-contacts/business-contact.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { emptyPostalAddress } from '../../shared/schemas/address.schema.js';
import { QUOTATION_ERROR_CODES } from './quotation.constants.js';
import type { QuotationClientSnapshot } from './quotation.types.js';
import type { PostalAddressFields } from '../../shared/schemas/address.schema.js';

function normalizeAddress(raw?: PostalAddressFields | null): PostalAddressFields {
  if (!raw) return emptyPostalAddress();
  return {
    addressLine1: raw.addressLine1?.trim() || null,
    addressLine2: raw.addressLine2?.trim() || null,
    city: raw.city?.trim() || null,
    state: raw.state?.trim() || null,
    stateCode: raw.stateCode?.trim() || null,
    pincode: raw.pincode?.trim() || null,
    country: raw.country?.trim() || null,
  };
}

export async function loadClientForQuotation(clientId: string): Promise<{
  _id: import('mongoose').Types.ObjectId;
  snapshot: QuotationClientSnapshot;
}> {
  const objectId = assertValidObjectId(clientId, 'clientId');
  const doc = await BusinessContact.findById(objectId);
  if (!doc || doc.isDeleted || doc.status !== 'active') {
    throw new AppError('Invalid or inactive client.', 400, QUOTATION_ERROR_CODES.INVALID_CLIENT);
  }

  return {
    _id: doc._id,
    snapshot: {
      contactName: doc.contactName,
      phoneNumber: doc.phoneNumber,
      email: doc.email?.trim() ? doc.email.trim().toLowerCase() : null,
      gstin: doc.gstin?.trim() ? doc.gstin.trim().toUpperCase() : null,
      billingAddress: normalizeAddress(doc.billingAddress),
      shippingAddress: normalizeAddress(doc.shippingAddress),
    },
  };
}

export function resolvePlaceOfSupplyFromSnapshot(
  snapshot: QuotationClientSnapshot,
  override?: { placeOfSupplyState?: string; placeOfSupplyStateCode?: string }
): { placeOfSupplyStateCode: string; placeOfSupplyState?: string } {
  if (override?.placeOfSupplyStateCode?.trim()) {
    return {
      placeOfSupplyStateCode: override.placeOfSupplyStateCode.trim(),
      placeOfSupplyState: override.placeOfSupplyState?.trim(),
    };
  }
  const shipping = snapshot.shippingAddress;
  if (shipping.stateCode?.trim()) {
    return {
      placeOfSupplyStateCode: shipping.stateCode.trim(),
      placeOfSupplyState: shipping.state?.trim() || undefined,
    };
  }
  const billing = snapshot.billingAddress;
  if (billing.stateCode?.trim()) {
    return {
      placeOfSupplyStateCode: billing.stateCode.trim(),
      placeOfSupplyState: billing.state?.trim() || undefined,
    };
  }
  throw new AppError(
    'Place of supply is required when client has no address state code.',
    400,
    'PLACE_OF_SUPPLY_REQUIRED'
  );
}