import type { CategoryDocument } from '../categories/category.model.js';
import type { ProductDocument } from '../products/product.model.js';
import type { SpecificationAttribute } from '../product-specifications/product-specification.types.js';
import { toCategorySummary, toSubcategorySummary } from '../product-specifications/product-specification.mapper.js';
import type { ProductVariantDocument } from './product-variant.model.js';
import type {
  AdminProductVariantDetail,
  AdminProductVariantListItem,
  ProductSummary,
  VariantAttributeDetail,
  VariantAttributeValues,
} from './product-variant.types.js';

function mapAttributesFromDoc(doc: ProductVariantDocument): VariantAttributeValues {
  const plain = doc.toObject({ flattenMaps: true }) as { attributes: VariantAttributeValues };
  return plain.attributes ?? {};
}

function formatDisplayValue(
  attr: SpecificationAttribute | undefined,
  value: string | number | boolean | string[]
): string {
  if (attr?.type === 'select' && typeof value === 'string') {
    const opt = attr.options?.find((o) => o.value === value);
    return opt?.displayLabel ?? value;
  }
  if (attr?.type === 'multiselect' && Array.isArray(value)) {
    return value
      .map((v) => {
        const opt = attr.options?.find((o) => o.value === v);
        return opt?.displayLabel ?? v;
      })
      .join(', ');
  }
  if (attr?.type === 'number' && typeof value === 'number') {
    const unit = attr.unit?.trim();
    return unit ? `${value} ${unit}` : String(value);
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  return String(value);
}

export function buildAttributeDetails(
  specAttributes: SpecificationAttribute[] | undefined,
  values: VariantAttributeValues
): VariantAttributeDetail[] {
  const byCode = new Map(specAttributes?.map((a) => [a.code, a]));
  return Object.keys(values)
    .sort()
    .map((code) => {
      const attr = byCode.get(code);
      const value = values[code];
      return {
        code,
        label: attr?.label ?? code,
        displayLabel: attr?.label ?? code,
        value,
        displayValue: formatDisplayValue(attr, value),
      };
    });
}

export function toProductSummary(doc: ProductDocument): ProductSummary {
  return {
    _id: doc._id,
    name: doc.name,
    productCode: doc.productCode,
    categoryId: doc.categoryId,
    subcategoryId: doc.subcategoryId,
  };
}

export function toAdminVariantListItem(
  doc: ProductVariantDocument,
  context?: {
    product?: ProductDocument | null;
    category?: CategoryDocument | null;
    subcategory?: CategoryDocument | null;
  }
): AdminProductVariantListItem {
  const item: AdminProductVariantListItem = {
    _id: doc._id,
    categoryId: doc.categoryId,
    subcategoryId: doc.subcategoryId,
    productId: doc.productId,
    variantCode: doc.variantCode,
    variantName: doc.variantName,
    attributes: mapAttributesFromDoc(doc),
    status: doc.status,
    isDefault: doc.isDefault,
    sortOrder: doc.sortOrder,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  if (context?.product) {
    item.product = toProductSummary(context.product);
  }
  if (context?.category) {
    item.category = toCategorySummary(context.category);
  }
  if (context?.subcategory) {
    item.subcategory = toSubcategorySummary(context.subcategory);
  }

  return item;
}

export function toAdminVariantDetail(
  doc: ProductVariantDocument,
  context: {
    product: ProductDocument;
    category: CategoryDocument | null;
    subcategory: CategoryDocument | null;
    specAttributes?: SpecificationAttribute[];
  }
): AdminProductVariantDetail {
  const attributes = mapAttributesFromDoc(doc);
  return {
    ...toAdminVariantListItem(doc, {
      product: context.product,
      category: context.category ?? undefined,
      subcategory: context.subcategory ?? undefined,
    }),
    attributeDetails: buildAttributeDetails(context.specAttributes, attributes),
  };
}