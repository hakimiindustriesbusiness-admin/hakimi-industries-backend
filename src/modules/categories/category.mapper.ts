import { mapCategoryImageForResponse } from './category.image.js';
import type { CategoryDocument } from './category.model.js';
import type {
  CategoryParentSummary,
  PublicCategory,
  PublicCategoryBySlug,
  PublicCategoryDetail,
  PublicCategoryTreeNode,
  PublicSubcategoryNode,
} from './category.types.js';

export function toPublicCategory(doc: CategoryDocument): PublicCategory {
  return {
    _id: doc._id,
    code: doc.code,
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    parentId: doc.parentId ?? null,
    image: mapCategoryImageForResponse(doc.image),
    isActive: doc.isActive,
    sortOrder: doc.sortOrder,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function toParentSummary(doc: CategoryDocument): CategoryParentSummary {
  return {
    _id: doc._id,
    code: doc.code,
    name: doc.name,
    slug: doc.slug,
  };
}

export function toSubcategoryNode(doc: CategoryDocument): PublicSubcategoryNode {
  return {
    _id: doc._id,
    code: doc.code,
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    image: mapCategoryImageForResponse(doc.image),
    sortOrder: doc.sortOrder,
  };
}

export function toTreeNode(
  main: CategoryDocument,
  children: CategoryDocument[]
): PublicCategoryTreeNode {
  return {
    _id: main._id,
    code: main.code,
    name: main.name,
    slug: main.slug,
    description: main.description,
    image: mapCategoryImageForResponse(main.image),
    sortOrder: main.sortOrder,
    subcategories: children.map(toSubcategoryNode),
  };
}

export function toPublicCategoryDetail(
  doc: CategoryDocument,
  options: {
    parent?: CategoryDocument | null;
    subcategoryCount?: number;
  } = {}
): PublicCategoryDetail {
  return {
    ...toPublicCategory(doc),
    parent: options.parent ? toParentSummary(options.parent) : options.parent === null ? null : undefined,
    subcategoryCount: options.subcategoryCount,
  };
}

export function toPublicCategoryBySlug(
  doc: CategoryDocument,
  options: {
    parent?: CategoryDocument | null;
    subcategories?: CategoryDocument[];
  } = {}
): PublicCategoryBySlug {
  const base = toPublicCategory(doc);
  return {
    ...base,
    parent: options.parent ? toParentSummary(options.parent) : options.parent === null ? null : undefined,
    subcategories: options.subcategories?.map(toSubcategoryNode),
  };
}