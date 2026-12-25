import type { Types } from 'mongoose';
import type { VariantStatus } from './product-variant.constants.js';
import type { CategorySummary, SubcategorySummary } from '../product-specifications/product-specification.types.js';

export type VariantAttributeValues = Record<string, string | number | boolean | string[]>;

export interface ProductSummary {
  _id: Types.ObjectId;
  name: string;
  productCode: string;
  subcategoryId: Types.ObjectId;
  categoryId: Types.ObjectId;
}

export interface VariantAttributeDetail {
  code: string;
  label: string;
  displayLabel: string;
  value: string | number | boolean | string[];
  displayValue: string;
}

export interface AdminProductVariantListItem {
  _id: Types.ObjectId;
  categoryId: Types.ObjectId;
  subcategoryId: Types.ObjectId;
  productId: Types.ObjectId;
  variantCode: string;
  variantName: string;
  attributes: VariantAttributeValues;
  status: VariantStatus;
  isDefault: boolean;
  sortOrder: number;
  product?: ProductSummary;
  category?: CategorySummary;
  subcategory?: SubcategorySummary;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminProductVariantDetail extends AdminProductVariantListItem {
  attributeDetails: VariantAttributeDetail[];
}