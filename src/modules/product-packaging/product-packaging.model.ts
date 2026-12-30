import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  PACKAGING_STATUS_VALUES,
  PACKAGING_TYPES,
  PACKAGING_UNITS,
  type PackagingStatus,
  type PackagingType,
  type PackagingUnit,
} from './product-packaging.constants.js';
import type { PackagingImage } from './product-packaging.types.js';

export interface IProductPackaging {
  packagingCode: string;
  packagingOption: string;
  packagingOptionNormalized: string;
  packagingType: PackagingType;
  customPackagingType?: string;
  quantity: number;
  unit: PackagingUnit;
  customUnit?: string;
  packagingImage: PackagingImage;
  sortOrder: number;
  /** Admin visibility — inactive options are hidden from admin operational pickers. */
  status: PackagingStatus;
  /** Client / quotation UI — only options with this true are shown to customers. */
  showOnClient: boolean;
  isStandard: boolean;
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type ProductPackagingDocument = IProductPackaging & Document<Types.ObjectId>;

const packagingImageSchema = new Schema<PackagingImage>(
  {
    key: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const productPackagingSchema = new Schema<ProductPackagingDocument>(
  {
    packagingCode: { type: String, required: true, trim: true, uppercase: true },
    packagingOption: { type: String, required: true, trim: true },
    packagingOptionNormalized: { type: String, required: true, trim: true, lowercase: true },
    packagingType: { type: String, enum: PACKAGING_TYPES, required: true, index: true },
    customPackagingType: { type: String, trim: true },
    quantity: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => typeof value === 'number' && value > 0,
        message: 'quantity must be greater than zero',
      },
    },
    unit: { type: String, enum: PACKAGING_UNITS, required: true, index: true },
    customUnit: { type: String, trim: true },
    packagingImage: { type: packagingImageSchema, required: true },
    sortOrder: { type: Number, default: 1, index: true },
    status: { type: String, enum: PACKAGING_STATUS_VALUES, default: 'active', index: true },
    showOnClient: { type: Boolean, default: false, index: true },
    isStandard: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'product_packaging' }
);

productPackagingSchema.index(
  { packagingCode: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

productPackagingSchema.index(
  { packagingOptionNormalized: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

productPackagingSchema.index({ status: 1, showOnClient: 1, sortOrder: 1 });

productPackagingSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const ProductPackaging = mongoose.model<ProductPackagingDocument>(
  'ProductPackaging',
  productPackagingSchema
);