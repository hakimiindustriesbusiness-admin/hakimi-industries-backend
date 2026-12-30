import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  BUSINESS_CONTACT_STATUS_VALUES,
  type BusinessContactStatus,
} from './business-contact.constants.js';
import {
  postalAddressSchema,
  type PostalAddressFields,
} from '../../shared/schemas/address.schema.js';

export interface IBusinessContact {
  contactCode: string;
  contactName: string;
  phoneNumber: string;
  email?: string;
  gstin?: string | null;
  billingAddress?: PostalAddressFields;
  shippingAddress?: PostalAddressFields;
  businessCategoryId: Types.ObjectId;
  status: BusinessContactStatus;
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type BusinessContactDocument = IBusinessContact & Document<Types.ObjectId>;

const businessContactSchema = new Schema<BusinessContactDocument>(
  {
    contactCode: { type: String, required: true, trim: true, uppercase: true },
    contactName: { type: String, required: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    gstin: { type: String, trim: true, uppercase: true, default: null },
    billingAddress: { type: postalAddressSchema, default: undefined },
    shippingAddress: { type: postalAddressSchema, default: undefined },
    businessCategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'BusinessCategory',
      required: true,
      index: true,
    },
    status: { type: String, enum: BUSINESS_CONTACT_STATUS_VALUES, default: 'active', index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'business_contacts' }
);

businessContactSchema.index({ contactCode: 1 }, { unique: true });
businessContactSchema.index({ createdAt: -1 });
businessContactSchema.index({ businessCategoryId: 1, status: 1, isDeleted: 1 });

businessContactSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const BusinessContact = mongoose.model<BusinessContactDocument>(
  'BusinessContact',
  businessContactSchema
);