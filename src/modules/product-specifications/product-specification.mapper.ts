import type { CategoryDocument } from '../categories/category.model.js';
import type { ProductSpecificationDocument } from './product-specification.model.js';
import type {
  AdminProductSpecification,
  CategorySummary,
  PublicProductSpecification,
  SpecificationAttribute,
  SpecificationOption,
  SubcategorySummary,
} from './product-specification.types.js';

export function toCategorySummary(doc: CategoryDocument): CategorySummary {
  return {
    _id: doc._id,
    code: doc.code,
    name: doc.name,
    slug: doc.slug,
  };
}

export function toSubcategorySummary(doc: CategoryDocument): SubcategorySummary {
  return {
    _id: doc._id,
    code: doc.code,
    name: doc.name,
    slug: doc.slug,
    parentId: doc.parentId!,
  };
}

function mapOption(raw: SpecificationOption): SpecificationOption {
  return {
    label: raw.label,
    displayLabel: raw.displayLabel,
    value: raw.value,
  };
}

function mapAttributesFromDoc(doc: ProductSpecificationDocument): SpecificationAttribute[] {
  const plain = doc.toObject({ flattenMaps: true }) as {
    attributes: SpecificationAttribute[];
  };
  return plain.attributes.map((attr) => ({
    ...attr,
    options: attr.options?.map((opt) => mapOption(opt)),
  }));
}

function sortAttributes(attrs: SpecificationAttribute[]): SpecificationAttribute[] {
  return [...attrs].sort(
    (a, b) => a.sortOrder - b.sortOrder || (a.code ?? '').localeCompare(b.code ?? '')
  );
}

export function toPublicProductSpecification(
  doc: ProductSpecificationDocument,
  subcategory?: CategoryDocument | null,
  category?: CategoryDocument | null
): PublicProductSpecification {
  return {
    _id: doc._id,
    categoryId: doc.categoryId,
    subcategoryId: doc.subcategoryId,
    category: category ? toCategorySummary(category) : undefined,
    subcategory: subcategory ? toSubcategorySummary(subcategory) : undefined,
    attributes: sortAttributes(mapAttributesFromDoc(doc)),
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function toAdminProductSpecification(
  doc: ProductSpecificationDocument,
  subcategory?: CategoryDocument | null,
  category?: CategoryDocument | null
): AdminProductSpecification {
  return {
    ...toPublicProductSpecification(doc, subcategory, category),
    isDeleted: doc.isDeleted,
    createdBy: doc.createdBy,
    updatedBy: doc.updatedBy,
  };
}