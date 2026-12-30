import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { ProductGalleryImage, ProductImage, ProductSeo } from './product.types.js';
import {
  PRODUCT_GST_TYPE_VALUES,
  PRODUCT_STATUS_VALUES,
  type ProductGstType,
  type ProductStatus,
} from './product.constants.js';

export interface IProduct {
  name: string;
  slug: string;
  categoryId: Types.ObjectId;
  subcategoryId: Types.ObjectId;
  shortDescription: string;
  fullDescription: string;
  productCode: string;
  thumbnailImage: ProductImage;
  galleryImages: ProductGalleryImage[];
  status: ProductStatus;
  sortOrder: number;
  isFeatured: boolean;
  hsnCode: string | null;
  gstApplicable: boolean;
  gstType: ProductGstType;
  gstValue: number;
  listPrice: number | null;
  seo: ProductSeo;
  isDeleted: boolean;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type ProductDocument = IProduct & Document<Types.ObjectId>;

const productImageSchema = new Schema<ProductImage>(
  {
    key: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const galleryImageSchema = new Schema<ProductGalleryImage>(
  {
    key: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true },
    sortOrder: { type: Number, required: true, min: 0, max: 9999 },
  },
  { _id: false }
);

const productSeoSchema = new Schema<ProductSeo>(
  {
    metaTitle: { type: String, required: true, trim: true },
    metaDescription: { type: String, required: true, trim: true },
    metaKeywords: { type: [String], default: [] },
  },
  { _id: false }
);

const productSchema = new Schema<ProductDocument>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    subcategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    shortDescription: { type: String, required: true, trim: true },
    fullDescription: { type: String, required: true, trim: true },
    productCode: { type: String, required: true, trim: true, uppercase: true, index: true },
    thumbnailImage: { type: productImageSchema, required: true },
    galleryImages: { type: [galleryImageSchema], default: [] },
    status: { type: String, enum: PRODUCT_STATUS_VALUES, default: 'active', index: true },
    sortOrder: { type: Number, default: 1, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    hsnCode: { type: String, trim: true, default: null },
    gstApplicable: { type: Boolean, default: true },
    gstType: {
      type: String,
      enum: PRODUCT_GST_TYPE_VALUES,
      default: 'percentage',
    },
    gstValue: { type: Number, min: 0, default: 0 },
    listPrice: { type: Number, min: 0, default: null },
    seo: { type: productSeoSchema, required: true },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'products' }
);

productSchema.index(
  { slug: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

productSchema.index(
  { productCode: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

productSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const Product = mongoose.model<ProductDocument>('Product', productSchema);