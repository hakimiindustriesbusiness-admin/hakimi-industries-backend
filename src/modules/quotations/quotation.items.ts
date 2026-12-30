import { Types } from 'mongoose';
import { Category } from '../categories/category.model.js';
import { Product } from '../products/product.model.js';
import { ProductVariant } from '../product-variants/product-variant.model.js';
import { ProductPackaging } from '../product-packaging/product-packaging.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { QUOTATION_ERROR_CODES } from './quotation.constants.js';
import { calculateQuotationLine } from './quotation.calculation.js';
import type { CalculableLine } from './quotation.calculation.js';
import type { QuotationLineInput, QuotationLineItem } from './quotation.types.js';
import type { QuotationSupplyType } from './quotation.constants.js';

export async function buildQuotationLineItems(
  items: QuotationLineInput[],
  supplyType: QuotationSupplyType
): Promise<QuotationLineItem[]> {
  if (!items.length) {
    throw new AppError('At least one quotation item is required.', 400, QUOTATION_ERROR_CODES.INVALID_ITEM);
  }

  const lines: QuotationLineItem[] = [];
  for (const item of items) {
    const base = await resolveLineBase(item);
    lines.push(calculateQuotationLine(base, supplyType));
  }
  return lines;
}

async function resolveLineBase(item: QuotationLineInput): Promise<CalculableLine> {
  if (item.itemType === 'manual') {
    const productName = item.productName?.trim();
    if (!productName) {
      throw new AppError('productName is required for manual items.', 400, QUOTATION_ERROR_CODES.INVALID_ITEM);
    }
    const unit = item.unit?.trim();
    if (!unit) {
      throw new AppError('unit is required.', 400, QUOTATION_ERROR_CODES.INVALID_ITEM);
    }
    const gstApplicable = item.gstApplicable ?? false;
    const gstType = item.gstType ?? (gstApplicable ? 'percentage' : null);
    return {
      itemType: 'manual',
      categoryId: null,
      subcategoryId: null,
      productId: null,
      variantId: null,
      packagingId: null,
      categoryName: null,
      subcategoryName: null,
      productName,
      variantName: null,
      packagingName: null,
      description: item.description?.trim() || null,
      quantity: item.quantity,
      unit,
      standardPrice: null,
      unitPrice: item.unitPrice,
      discountType: item.discountType ?? null,
      discountValue: item.discountValue ?? 0,
      hsnCode: item.hsnCode?.trim() || null,
      gstApplicable,
      gstType,
      gstValue: item.gstValue ?? 0,
      priceIncludesGst: item.priceIncludesGst ?? false,
    };
  }

  if (!item.categoryId || !item.subcategoryId || !item.productId) {
    throw new AppError(
      'categoryId, subcategoryId, and productId are required for catalog items.',
      400,
      QUOTATION_ERROR_CODES.INVALID_PRODUCT
    );
  }

  const category = await loadMainCategory(item.categoryId);
  const subcategory = await loadSubcategory(item.subcategoryId, category._id);
  const product = await loadProduct(item.productId, category._id, subcategory._id);

  let variantName: string | null = null;
  let variantId: Types.ObjectId | null = null;
  if (item.variantId) {
    const variant = await loadVariant(item.variantId, product._id);
    variantId = variant._id;
    variantName = variant.variantName;
  }

  let packagingName: string | null = null;
  let packagingId: Types.ObjectId | null = null;
  let unit = item.unit?.trim() || 'pieces';
  if (item.packagingId) {
    const packaging = await loadPackaging(item.packagingId);
    packagingId = packaging._id;
    packagingName = packaging.packagingOption;
    unit = item.unit?.trim() || packaging.unit;
  }

  if (!item.unit?.trim() && !item.packagingId) {
    unit = 'pieces';
  }

  const standardPrice = product.listPrice ?? null;
  return {
    itemType: 'catalog',
    categoryId: category._id,
    subcategoryId: subcategory._id,
    productId: product._id,
    variantId,
    packagingId,
    categoryName: category.name,
    subcategoryName: subcategory.name,
    productName: product.name,
    variantName,
    packagingName,
    description: item.description?.trim() || product.shortDescription || null,
    quantity: item.quantity,
    unit,
    standardPrice,
    unitPrice: item.unitPrice,
    discountType: item.discountType ?? null,
    discountValue: item.discountValue ?? 0,
    hsnCode: product.hsnCode?.trim() || null,
    gstApplicable: product.gstApplicable,
    gstType: product.gstApplicable ? product.gstType : null,
    gstValue: product.gstApplicable ? product.gstValue : 0,
    priceIncludesGst: item.priceIncludesGst ?? false,
  };
}

async function loadMainCategory(categoryId: string) {
  const id = assertValidObjectId(categoryId, 'categoryId');
  const doc = await Category.findById(id);
  if (!doc || doc.isDeleted || !doc.isActive || doc.parentId != null) {
    throw new AppError('Invalid category.', 400, QUOTATION_ERROR_CODES.INVALID_PRODUCT);
  }
  return doc;
}

async function loadSubcategory(subcategoryId: string, categoryId: Types.ObjectId) {
  const id = assertValidObjectId(subcategoryId, 'subcategoryId');
  const doc = await Category.findById(id);
  if (!doc || doc.isDeleted || !doc.isActive || !doc.parentId?.equals(categoryId)) {
    throw new AppError('Invalid subcategory.', 400, QUOTATION_ERROR_CODES.INVALID_PRODUCT);
  }
  return doc;
}

async function loadProduct(productId: string, categoryId: Types.ObjectId, subcategoryId: Types.ObjectId) {
  const id = assertValidObjectId(productId, 'productId');
  const doc = await Product.findById(id);
  if (!doc || doc.isDeleted || doc.status !== 'active') {
    throw new AppError('Invalid product.', 400, QUOTATION_ERROR_CODES.INVALID_PRODUCT);
  }
  if (!doc.categoryId.equals(categoryId) || !doc.subcategoryId.equals(subcategoryId)) {
    throw new AppError('Product does not match category selection.', 400, QUOTATION_ERROR_CODES.INVALID_PRODUCT);
  }
  return doc;
}

async function loadVariant(variantId: string, productId: Types.ObjectId) {
  const id = assertValidObjectId(variantId, 'variantId');
  const doc = await ProductVariant.findById(id);
  if (!doc || doc.isDeleted || doc.status !== 'active' || !doc.productId.equals(productId)) {
    throw new AppError('Invalid variant.', 400, QUOTATION_ERROR_CODES.INVALID_VARIANT);
  }
  return doc;
}

async function loadPackaging(packagingId: string) {
  const id = assertValidObjectId(packagingId, 'packagingId');
  const doc = await ProductPackaging.findById(id);
  if (!doc || doc.isDeleted || doc.status !== 'active') {
    throw new AppError('Invalid packaging.', 400, QUOTATION_ERROR_CODES.INVALID_PACKAGING);
  }
  return doc;
}