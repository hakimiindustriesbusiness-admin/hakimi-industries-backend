import type { Types } from 'mongoose';
import type { AttributeType, SpecificationStatus } from './product-specification.constants.js';

/** One choice for `select` / `multiselect` attributes. */
export interface SpecificationOption {
  label: string;
  displayLabel: string;
  value: string;
}

export type SpecificationAttributeInput = Omit<
  SpecificationAttribute,
  'code' | 'sortOrder' | 'options'
> & {
  sortOrder?: number;
  options?: SpecificationOption[];
};

export interface SpecificationAttribute {
  /** Auto-generated from `label` (slug, underscores; unique within config). */
  code: string;
  label: string;
  type: AttributeType;
  required: boolean;
  sortOrder: number;
  isActive: boolean;
  options?: SpecificationOption[];
  unit?: string;
  placeholder?: string;
  /** Numeric bounds (`number` type only). */
  min?: number;
  max?: number;
  /** Character bounds (`text` / `textarea` only). */
  minLength?: number;
  maxLength?: number;
}

export interface CategorySummary {
  _id: Types.ObjectId;
  code: string;
  name: string;
  slug: string;
}

export interface SubcategorySummary {
  _id: Types.ObjectId;
  code: string;
  name: string;
  slug: string;
  parentId: Types.ObjectId;
}

export interface PublicProductSpecification {
  _id: Types.ObjectId;
  categoryId: Types.ObjectId;
  subcategoryId: Types.ObjectId;
  category?: CategorySummary;
  subcategory?: SubcategorySummary;
  attributes: SpecificationAttribute[];
  status: SpecificationStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminProductSpecification extends PublicProductSpecification {
  isDeleted: boolean;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
}