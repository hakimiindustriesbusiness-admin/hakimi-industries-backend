import type { Types } from 'mongoose';
import type { ProductGstType, ProductStatus } from './product.constants.js';

export interface ProductImage {
  key: string;
  url: string;
  alt: string;
}

export interface ProductGalleryImage extends ProductImage {
  sortOrder: number;
}

export interface ProductSeo {
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string[];
}

export interface PublicProduct {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  categoryId: Types.ObjectId;
  subcategoryId: Types.ObjectId;
  shortDescription: string;
  fullDescription: string;
  /** Business id: `PR-001`, `PR-002`, … (auto-assigned on create). */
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
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminProduct extends PublicProduct {
  isDeleted: boolean;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
}