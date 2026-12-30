import mongoose, { Schema, type Document } from 'mongoose';

export interface IBusinessProfile {
  _id: string;
  legalName: string;
  registeredStateCode: string;
  registeredStateName: string;
  updatedAt: Date;
}

export type BusinessProfileDocument = IBusinessProfile & Document<string>;

const businessProfileSchema = new Schema<BusinessProfileDocument>(
  {
    _id: { type: String, required: true, default: 'default' },
    legalName: { type: String, required: true, trim: true },
    registeredStateCode: { type: String, required: true, trim: true },
    registeredStateName: { type: String, required: true, trim: true },
    updatedAt: { type: Date, required: true, default: () => new Date() },
  },
  { versionKey: false, collection: 'business_profiles' }
);

export const BusinessProfile = mongoose.model<BusinessProfileDocument>(
  'BusinessProfile',
  businessProfileSchema
);