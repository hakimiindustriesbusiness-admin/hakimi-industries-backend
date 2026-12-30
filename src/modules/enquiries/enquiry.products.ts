import { Types } from 'mongoose';
import { Category } from '../categories/category.model.js';
import { Product } from '../products/product.model.js';
import { ProductVariant } from '../product-variants/product-variant.model.js';
import { ProductPackaging } from '../product-packaging/product-packaging.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { ENQUIRY_ERROR_CODES, type EnquiryRequirementType } from './enquiry.constants.js';
import type { EnquiryProductLine } from './enquiry.types.js';

export type ProductLineInput = {
  requirementType: EnquiryRequirementType;
  categoryId?: string;
  subcategoryId?: string;
  productId?: string;
  variantId?: string;
  packagingId?: string;
  requestedQuantity?: number;
  requirementDescription?: string;
};

async function loadActiveMainCategory(categoryId: string) {
  const objectId = assertValidObjectId(categoryId, 'categoryId');
  const doc = await Category.findById(objectId);
  if (!doc || doc.isDeleted || !doc.isActive || doc.parentId != null) {
    throw new AppError('Invalid main category.', 400, ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE);
  }
  return doc;
}

async function loadActiveSubcategory(subcategoryId: string, categoryId: Types.ObjectId) {
  const objectId = assertValidObjectId(subcategoryId, 'subcategoryId');
  const doc = await Category.findById(objectId);
  if (!doc || doc.isDeleted || !doc.isActive || doc.parentId == null) {
    throw new AppError('Invalid subcategory.', 400, ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE);
  }
  if (!doc.parentId.equals(categoryId)) {
    throw new AppError(
      'Subcategory does not belong to the selected category.',
      400,
      ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE
    );
  }
  return doc;
}

export async function buildValidatedProductLines(
  items: ProductLineInput[] | undefined
): Promise<EnquiryProductLine[]> {
  if (!items?.length) return [];

  const lines: EnquiryProductLine[] = [];
  for (const item of items) {
    if (item.requirementType === 'free_text') {
      const description = item.requirementDescription?.trim();
      if (!description) {
        throw new AppError(
          'requirementDescription is required for free_text requirements.',
          400,
          ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE
        );
      }
      const line: EnquiryProductLine = {
        _id: new Types.ObjectId(),
        requirementType: 'free_text',
        requirementDescription: description,
        requestedQuantity: item.requestedQuantity,
      };

      if (item.categoryId && item.subcategoryId) {
        const category = await loadActiveMainCategory(item.categoryId);
        const subcategory = await loadActiveSubcategory(item.subcategoryId, category._id);
        line.categoryId = category._id;
        line.subcategoryId = subcategory._id;
        line.categoryName = category.name;
        line.subcategoryName = subcategory.name;
      }

      if (item.productId) {
        const product = await assertProduct(item.productId, line.subcategoryId, line.categoryId);
        line.productId = product._id;
        line.productName = product.name;
      }
      if (item.variantId && line.productId) {
        const variant = await assertVariant(item.variantId, line.productId);
        line.variantId = variant._id;
        line.variantName = variant.variantName;
      }
      if (item.packagingId) {
        const packaging = await assertPackaging(item.packagingId);
        line.packagingId = packaging._id;
        line.packagingName = packaging.packagingOption;
      }
      lines.push(line);
      continue;
    }

    if (!item.categoryId || !item.subcategoryId) {
      throw new AppError(
        'categoryId and subcategoryId are required for catalog requirements.',
        400,
        ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE
      );
    }

    const category = await loadActiveMainCategory(item.categoryId);
    const subcategory = await loadActiveSubcategory(item.subcategoryId, category._id);

    const line: EnquiryProductLine = {
      _id: new Types.ObjectId(),
      requirementType: 'catalog',
      categoryId: category._id,
      subcategoryId: subcategory._id,
      categoryName: category.name,
      subcategoryName: subcategory.name,
      requestedQuantity: item.requestedQuantity,
      requirementDescription: item.requirementDescription?.trim() || undefined,
    };

    if (item.productId) {
      const product = await assertProduct(item.productId, subcategory._id, category._id);
      line.productId = product._id;
      line.productName = product.name;
    }
    if (item.variantId) {
      if (!line.productId) {
        throw new AppError(
          'productId is required when variantId is supplied.',
          400,
          ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE
        );
      }
      const variant = await assertVariant(item.variantId, line.productId);
      line.variantId = variant._id;
      line.variantName = variant.variantName;
    }
    if (item.packagingId) {
      const packaging = await assertPackaging(item.packagingId);
      line.packagingId = packaging._id;
      line.packagingName = packaging.packagingOption;
    }

    lines.push(line);
  }

  return lines;
}

async function assertProduct(
  productId: string,
  subcategoryId: Types.ObjectId | undefined,
  categoryId: Types.ObjectId | undefined
) {
  const objectId = assertValidObjectId(productId, 'productId');
  const product = await Product.findById(objectId);
  if (!product || product.isDeleted || product.status !== 'active') {
    throw new AppError('Invalid product.', 400, ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE);
  }
  if (subcategoryId && categoryId) {
    if (!product.subcategoryId.equals(subcategoryId) || !product.categoryId.equals(categoryId)) {
      throw new AppError(
        'Product does not belong to the selected subcategory.',
        400,
        ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE
      );
    }
  }
  return product;
}

async function assertVariant(variantId: string, productId: Types.ObjectId) {
  const objectId = assertValidObjectId(variantId, 'variantId');
  const variant = await ProductVariant.findById(objectId);
  if (!variant || variant.isDeleted || variant.status !== 'active') {
    throw new AppError('Invalid variant.', 400, ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE);
  }
  if (!variant.productId.equals(productId)) {
    throw new AppError(
      'Variant does not belong to the selected product.',
      400,
      ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE
    );
  }
  return variant;
}

async function assertPackaging(packagingId: string) {
  const objectId = assertValidObjectId(packagingId, 'packagingId');
  const packaging = await ProductPackaging.findById(objectId);
  if (!packaging || packaging.isDeleted || packaging.status !== 'active') {
    throw new AppError('Invalid packaging option.', 400, ENQUIRY_ERROR_CODES.INVALID_PRODUCT_LINE);
  }
  return packaging;
}