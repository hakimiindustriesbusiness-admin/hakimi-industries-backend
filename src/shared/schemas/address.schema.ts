import { Schema } from 'mongoose';

export interface PostalAddressFields {
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  stateCode: string | null;
  pincode: string | null;
  country: string | null;
}

export const postalAddressSchema = new Schema<PostalAddressFields>(
  {
    addressLine1: { type: String, trim: true, default: null },
    addressLine2: { type: String, trim: true, default: null },
    city: { type: String, trim: true, default: null },
    state: { type: String, trim: true, default: null },
    stateCode: { type: String, trim: true, default: null },
    pincode: { type: String, trim: true, default: null },
    country: { type: String, trim: true, default: null },
  },
  { _id: false }
);

export function emptyPostalAddress(): PostalAddressFields {
  return {
    addressLine1: null,
    addressLine2: null,
    city: null,
    state: null,
    stateCode: null,
    pincode: null,
    country: null,
  };
}