import type { Types } from 'mongoose';

export interface CategoryImage {
  key: string;
  url: string;
  alt: string;
}

export interface PublicCategory {
  _id: Types.ObjectId;
  /** Business id: `CA-001` (main) or `SC-001` (subcategory). */
  code: string;
  name: string;
  slug: string;
  description?: string;
  parentId: Types.ObjectId | null;
  image?: CategoryImage | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryParentSummary {
  _id: Types.ObjectId;
  code: string;
  name: string;
  slug: string;
}

export interface PublicCategoryDetail extends PublicCategory {
  parent?: CategoryParentSummary | null;
  subcategoryCount?: number;
}

export interface PublicSubcategoryNode {
  _id: Types.ObjectId;
  code: string;
  name: string;
  slug: string;
  description?: string;
  image?: CategoryImage | null;
  sortOrder: number;
}

export interface PublicCategoryTreeNode {
  _id: Types.ObjectId;
  code: string;
  name: string;
  slug: string;
  description?: string;
  image?: CategoryImage | null;
  sortOrder: number;
  subcategories: PublicSubcategoryNode[];
}

export interface PublicCategoryBySlug extends PublicCategory {
  parent?: CategoryParentSummary | null;
  subcategories?: PublicSubcategoryNode[];
}