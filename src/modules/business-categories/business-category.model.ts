import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  BUSINESS_CATEGORY_STATUS_VALUES,
  type BusinessCategoryStatus,
} from './business-category.constants.js';

export interface IBusinessCategory {
  categoryCode: string;
  name: string;
  nameNormalized: string;
  description?: string;
  sortOrder: number;
  status: BusinessCategoryStatus;
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type BusinessCategoryDocument = IBusinessCategory & Document<Types.ObjectId>;

const businessCategorySchema = new Schema<BusinessCategoryDocument>(
  {
    categoryCode: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    nameNormalized: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, trim: true },
    sortOrder: { type: Number, default: 1, min: 0, max: 9999, index: true },
    status: { type: String, enum: BUSINESS_CATEGORY_STATUS_VALUES, default: 'active', index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'business_categories' }
);

businessCategorySchema.index({ categoryCode: 1 }, { unique: true });

businessCategorySchema.index(
  { nameNormalized: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

businessCategorySchema.index({ status: 1, sortOrder: 1 });

businessCategorySchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const BusinessCategory = mongoose.model<BusinessCategoryDocument>(
  'BusinessCategory',
  businessCategorySchema
);