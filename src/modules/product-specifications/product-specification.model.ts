import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ATTRIBUTE_TYPE_VALUES,
  SPECIFICATION_STATUS_VALUES,
  type SpecificationStatus,
} from './product-specification.constants.js';
import type { SpecificationAttribute, SpecificationOption } from './product-specification.types.js';

export interface IProductSpecification {
  categoryId: Types.ObjectId;
  subcategoryId: Types.ObjectId;
  attributes: SpecificationAttribute[];
  status: SpecificationStatus;
  isDeleted: boolean;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type ProductSpecificationDocument = IProductSpecification & Document<Types.ObjectId>;

const optionSchema = new Schema<SpecificationOption>(
  {
    label: { type: String, required: true, trim: true },
    displayLabel: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const attributeSchema = new Schema<SpecificationAttribute>(
  {
    code: { type: String, required: true, trim: true, lowercase: true },
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: ATTRIBUTE_TYPE_VALUES, required: true },
    required: { type: Boolean, default: false },
    sortOrder: { type: Number, required: true, min: 0, max: 9999 },
    isActive: { type: Boolean, default: true },
    options: { type: [optionSchema], default: undefined },
    unit: { type: String, trim: true },
    placeholder: { type: String, trim: true },
    min: { type: Number },
    max: { type: Number },
    minLength: { type: Number, min: 0 },
    maxLength: { type: Number, min: 0 },
  },
  { _id: false }
);

const productSpecificationSchema = new Schema<ProductSpecificationDocument>(
  {
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    subcategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    attributes: { type: [attributeSchema], default: [] },
    status: { type: String, enum: SPECIFICATION_STATUS_VALUES, default: 'active', index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'product_specifications' }
);

productSpecificationSchema.index(
  { subcategoryId: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

productSpecificationSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const ProductSpecification = mongoose.model<ProductSpecificationDocument>(
  'ProductSpecification',
  productSpecificationSchema
);