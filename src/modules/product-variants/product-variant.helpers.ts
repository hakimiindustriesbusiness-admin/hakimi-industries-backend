import type { Types } from 'mongoose';
import { Category, type CategoryDocument } from '../categories/category.model.js';
import { Product, type ProductDocument } from '../products/product.model.js';
import { ProductSpecification } from '../product-specifications/product-specification.model.js';
import { productSpecificationService } from '../product-specifications/product-specification.service.js';
import type { AdminProductSpecification } from '../product-specifications/product-specification.types.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import { PRODUCT_VARIANT_ERROR_CODES } from './product-variant.constants.js';
import {
  ProductVariant,
  type ProductVariantDocument,
} from './product-variant.model.js';
import { toAdminVariantDetail, toAdminVariantListItem } from './product-variant.mapper.js';
import type { AdminProductVariantDetail, AdminProductVariantListItem } from './product-variant.types.js';

export async function loadActiveProduct(productId: string): Promise<ProductDocument> {
  const objectId = assertValidObjectId(productId, 'productId');
  const product = await Product.findById(objectId);
  if (!product) {
    throw new AppError('Product not found.', 404, PRODUCT_VARIANT_ERROR_CODES.INVALID_PRODUCT);
  }
  if (product.status !== 'active') {
    throw new AppError('Product is not active.', 400, PRODUCT_VARIANT_ERROR_CODES.PRODUCT_INACTIVE);
  }
  return product;
}

export async function assertCategorySubcategoryProduct(
  categoryId: string,
  subcategoryId: string,
  productId: string,
  options?: { urlProductId?: string }
): Promise<{
  product: ProductDocument;
  category: CategoryDocument;
  subcategory: CategoryDocument;
}> {
  if (options?.urlProductId && options.urlProductId !== productId) {
    throw new AppError(
      'productId in the URL does not match productId in the request body.',
      400,
      PRODUCT_VARIANT_ERROR_CODES.PRODUCT_MISMATCH
    );
  }

  const categoryObjectId = assertValidObjectId(categoryId, 'categoryId');
  const subcategoryObjectId = assertValidObjectId(subcategoryId, 'subcategoryId');
  const productObjectId = assertValidObjectId(productId, 'productId');

  const [category, subcategory, product] = await Promise.all([
    Category.findById(categoryObjectId),
    Category.findById(subcategoryObjectId),
    Product.findById(productObjectId),
  ]);

  if (!category || category.parentId != null) {
    throw new AppError('Invalid main category.', 400, PRODUCT_VARIANT_ERROR_CODES.CATEGORY_MISMATCH);
  }
  if (!subcategory || subcategory.parentId == null) {
    throw new AppError('Invalid subcategory.', 400, PRODUCT_VARIANT_ERROR_CODES.CATEGORY_MISMATCH);
  }
  if (!subcategory.parentId.equals(category._id)) {
    throw new AppError(
      'Subcategory does not belong to the selected main category.',
      400,
      PRODUCT_VARIANT_ERROR_CODES.CATEGORY_MISMATCH
    );
  }
  if (!product) {
    throw new AppError('Product not found.', 404, PRODUCT_VARIANT_ERROR_CODES.INVALID_PRODUCT);
  }
  if (product.status !== 'active') {
    throw new AppError('Product is not active.', 400, PRODUCT_VARIANT_ERROR_CODES.PRODUCT_INACTIVE);
  }
  if (!product.categoryId.equals(category._id) || !product.subcategoryId.equals(subcategory._id)) {
    throw new AppError(
      'productId does not belong to the given categoryId and subcategoryId.',
      400,
      PRODUCT_VARIANT_ERROR_CODES.CATEGORY_MISMATCH
    );
  }

  return { product, category, subcategory };
}

export async function loadActiveSpecificationForProduct(
  product: ProductDocument
): Promise<AdminProductSpecification> {
  const spec = await productSpecificationService.getBySubcategoryId(String(product.subcategoryId));
  if (spec.status !== 'active') {
    throw new AppError(
      'Product specification is not active for this subcategory.',
      400,
      PRODUCT_VARIANT_ERROR_CODES.SPEC_INACTIVE
    );
  }
  return spec;
}

export async function findVariantForProduct(
  productId: Types.ObjectId,
  variantId: string
): Promise<ProductVariantDocument> {
  const variantObjectId = assertValidObjectId(variantId, 'variantId');
  const variant = await ProductVariant.findOne({ _id: variantObjectId, productId });
  if (!variant) {
    throw new AppError('Product variant not found.', 404, PRODUCT_VARIANT_ERROR_CODES.NOT_FOUND);
  }
  return variant;
}

export async function resolveNextSortOrder(productId: Types.ObjectId): Promise<number> {
  const top = await ProductVariant.findOne({ productId })
    .sort({ sortOrder: -1 })
    .select('sortOrder')
    .lean();
  return Math.min(Math.max((top?.sortOrder ?? 0) + 1, 1), 9999);
}

export async function unsetOtherDefaults(
  productId: Types.ObjectId,
  exceptId?: Types.ObjectId
): Promise<void> {
  const filter: Record<string, unknown> = { productId, isDefault: true };
  if (exceptId) {
    filter._id = { $ne: exceptId };
  }
  await ProductVariant.updateMany(filter, { $set: { isDefault: false } });
}

export function mapMongoDuplicateError(err: unknown): never {
  if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
    const message = String((err as { message?: string }).message ?? '');
    if (message.includes('attributeCombinationHash')) {
      throw new AppError(
        'A variant with this attribute combination already exists for this product.',
        409,
        PRODUCT_VARIANT_ERROR_CODES.DUPLICATE_COMBINATION
      );
    }
    if (message.includes('variantCode')) {
      throw new AppError(
        'Generated variant code already exists.',
        409,
        PRODUCT_VARIANT_ERROR_CODES.DUPLICATE_CODE
      );
    }
    throw new AppError('Duplicate product variant.', 409, PRODUCT_VARIANT_ERROR_CODES.DUPLICATE_COMBINATION);
  }
  throw err;
}

export async function findProductIdsMatchingSearch(search: string): Promise<Types.ObjectId[]> {
  const term = escapeRegexLiteral(search.trim());
  if (!term) return [];
  const rows = await Product.find({
    status: 'active',
    $or: [
      { name: { $regex: term, $options: 'i' } },
      { productCode: { $regex: term, $options: 'i' } },
    ],
  }).select('_id');
  return rows.map((r) => r._id);
}

export async function enrichListItems(
  rows: ProductVariantDocument[]
): Promise<AdminProductVariantListItem[]> {
  const productIds = [...new Set(rows.map((r) => String(r.productId)))];
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const categoryIds = new Set<string>();
  for (const row of rows) {
    categoryIds.add(String(row.categoryId));
    categoryIds.add(String(row.subcategoryId));
  }
  const categories = await Category.find({ _id: { $in: [...categoryIds] } });
  const categoryMap = new Map(categories.map((c) => [String(c._id), c]));

  return rows.map((row) =>
    toAdminVariantListItem(row, {
      product: productMap.get(String(row.productId)),
      category: categoryMap.get(String(row.categoryId)),
      subcategory: categoryMap.get(String(row.subcategoryId)),
    })
  );
}

export async function toVariantDetail(
  variant: ProductVariantDocument,
  product: ProductDocument
): Promise<AdminProductVariantDetail> {
  const [category, subcategory, spec] = await Promise.all([
    Category.findById(variant.categoryId),
    Category.findById(variant.subcategoryId),
    ProductSpecification.findOne({ subcategoryId: variant.subcategoryId }),
  ]);
  return toAdminVariantDetail(variant, {
    product,
    category,
    subcategory,
    specAttributes: spec?.attributes,
  });
}