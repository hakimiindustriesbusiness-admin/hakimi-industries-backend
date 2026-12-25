import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  VARIANT_STATUS_VALUES,
  type VariantStatus,
} from './product-variant.constants.js';
import type { VariantAttributeValues } from './product-variant.types.js';

export interface IProductVariant {
  categoryId: Types.ObjectId;
  subcategoryId: Types.ObjectId;
  productId: Types.ObjectId;
  variantCode: string;
  variantName: string;
  attributes: VariantAttributeValues;
  attributeCombinationHash: string;
  isDefault: boolean;
  status: VariantStatus;
  sortOrder: number;
  isDeleted: boolean;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type ProductVariantDocument = IProductVariant & Document<Types.ObjectId>;

const productVariantSchema = new Schema<ProductVariantDocument>(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    subcategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    variantCode: { type: String, required: true, trim: true, uppercase: true },
    variantName: { type: String, required: true, trim: true },
    attributes: { type: Schema.Types.Mixed, required: true },
    attributeCombinationHash: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false, index: true },
    status: { type: String, enum: VARIANT_STATUS_VALUES, default: 'active', index: true },
    sortOrder: { type: Number, default: 1, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'product_variants' }
);

productVariantSchema.index(
  { variantCode: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

productVariantSchema.index({ categoryId: 1, subcategoryId: 1, productId: 1 });

productVariantSchema.index(
  { productId: 1, attributeCombinationHash: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

productVariantSchema.index(
  { productId: 1, isDefault: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false, isDefault: true, status: 'active' },
  }
);

productVariantSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const ProductVariant = mongoose.model<ProductVariantDocument>(
  'ProductVariant',
  productVariantSchema
);