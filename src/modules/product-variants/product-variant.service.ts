import type { Types } from 'mongoose';
import mongoose from 'mongoose';
import { productService } from '../products/product.service.js';
import { AppError } from '../../shared/errors/AppError.js';
import { buildPaginationMeta, parsePagination } from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import { ProductVariant, type ProductVariantDocument } from './product-variant.model.js';
import { PRODUCT_VARIANT_ERROR_CODES, type VariantStatus } from './product-variant.constants.js';
import {
  buildAttributeCombinationHash,
  validateVariantAttributes,
} from './product-variant.attributes.js';
import { generateNextVariantCode } from './product-variant.code.js';
import { toAdminVariantListItem } from './product-variant.mapper.js';
import type { AdminProductVariantDetail, AdminProductVariantListItem } from './product-variant.types.js';
import type { CreateProductVariantInput, UpdateProductVariantInput } from './product-variant.validation.js';
import type { AdminProduct } from '../products/product.types.js';
import type { AdminProductSpecification } from '../product-specifications/product-specification.types.js';
import {
  assertCategorySubcategoryProduct,
  enrichListItems,
  findProductIdsMatchingSearch,
  findVariantForProduct,
  loadActiveProduct,
  loadActiveSpecificationForProduct,
  mapMongoDuplicateError,
  resolveNextSortOrder,
  toVariantDetail,
  unsetOtherDefaults,
} from './product-variant.helpers.js';

export const productVariantService = {
  async listProductsForVariants(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    categoryId?: string;
    subcategoryId?: string;
    sort?: 'sortOrder' | 'name' | 'createdAt' | 'productCode';
    order?: 'asc' | 'desc';
  }): Promise<{ items: AdminProduct[]; pagination: PaginationMeta }> {
    return productService.listProductsAdmin({ ...query, status: 'active' });
  },

  async getVariantSpecifications(productId: string): Promise<
    AdminProductSpecification & {
      product: { _id: Types.ObjectId; name: string; productCode: string };
    }
  > {
    const product = await loadActiveProduct(productId);
    const spec = await loadActiveSpecificationForProduct(product);
    return {
      ...spec,
      product: { _id: product._id, name: product.name, productCode: product.productCode },
    };
  },

  async listGlobal(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    status?: VariantStatus;
    productId?: string;
    categoryId?: string;
    subcategoryId?: string;
    sort?: 'updatedAt' | 'createdAt' | 'sortOrder' | 'variantCode' | 'variantName';
    order?: 'asc' | 'desc';
  }): Promise<{ items: AdminProductVariantListItem[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;
    if (query.categoryId) filter.categoryId = assertValidObjectId(query.categoryId, 'categoryId');
    if (query.subcategoryId) {
      filter.subcategoryId = assertValidObjectId(query.subcategoryId, 'subcategoryId');
    }
    if (query.productId) filter.productId = assertValidObjectId(query.productId, 'productId');

    if (query.search?.trim()) {
      const term = escapeRegexLiteral(query.search.trim());
      if (term) {
        const orClauses: Record<string, unknown>[] = [
          { variantCode: { $regex: term, $options: 'i' } },
          { variantName: { $regex: term, $options: 'i' } },
        ];
        const productIdsFromSearch = await findProductIdsMatchingSearch(query.search);
        if (productIdsFromSearch.length > 0) {
          orClauses.push({ productId: { $in: productIdsFromSearch } });
        }
        filter.$or = orClauses;
      }
    }

    const sortField = query.sort ?? 'updatedAt';
    const sortDir = query.order === 'asc' ? 1 : -1;

    const [totalItems, rows] = await Promise.all([
      ProductVariant.countDocuments(filter),
      ProductVariant.find(filter)
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(perPage),
    ]);

    return {
      items: await enrichListItems(rows),
      pagination: buildPaginationMeta(totalItems, page, perPage),
    };
  },

  async listByProduct(
    productId: string,
    query: {
      page?: unknown;
      perPage?: unknown;
      search?: string;
      status?: VariantStatus;
      sort?: 'updatedAt' | 'createdAt' | 'sortOrder' | 'variantCode' | 'variantName';
      order?: 'asc' | 'desc';
    }
  ): Promise<{ items: AdminProductVariantListItem[]; pagination: PaginationMeta }> {
    const product = await loadActiveProduct(productId);
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = { productId: product._id };
    if (query.status) filter.status = query.status;

    if (query.search?.trim()) {
      const term = escapeRegexLiteral(query.search.trim());
      if (term) {
        filter.$or = [
          { variantCode: { $regex: term, $options: 'i' } },
          { variantName: { $regex: term, $options: 'i' } },
        ];
      }
    }

    const sortField = query.sort ?? 'sortOrder';
    const sortDir = query.order === 'desc' ? -1 : 1;

    const [totalItems, rows] = await Promise.all([
      ProductVariant.countDocuments(filter),
      ProductVariant.find(filter)
        .sort({ [sortField]: sortDir, variantName: 1 })
        .skip(skip)
        .limit(perPage),
    ]);

    const items = rows.map((row) =>
      toAdminVariantListItem(row, { product, category: undefined, subcategory: undefined })
    );

    return { items, pagination: buildPaginationMeta(totalItems, page, perPage) };
  },

  async getOne(productId: string, variantId: string): Promise<AdminProductVariantDetail> {
    const product = await loadActiveProduct(productId);
    const variant = await findVariantForProduct(product._id, variantId);
    return toVariantDetail(variant, product);
  },

  async create(
    input: CreateProductVariantInput,
    audit: { userId: Types.ObjectId },
    options?: { urlProductId?: string }
  ): Promise<AdminProductVariantDetail> {
    const { product } = await assertCategorySubcategoryProduct(
      input.categoryId,
      input.subcategoryId,
      input.productId,
      options
    );
    const spec = await loadActiveSpecificationForProduct(product);
    const attributes = validateVariantAttributes(spec.attributes, input.attributes);
    const variantCode = await generateNextVariantCode();
    const docPayload = {
      categoryId: product.categoryId,
      subcategoryId: product.subcategoryId,
      productId: product._id,
      variantCode,
      variantName: input.variantName.trim(),
      attributes,
      attributeCombinationHash: buildAttributeCombinationHash(attributes),
      isDefault: input.isDefault ?? false,
      status: input.status ?? 'active',
      sortOrder:
        input.sortOrder !== undefined ? input.sortOrder : await resolveNextSortOrder(product._id),
      createdBy: audit.userId,
      updatedBy: audit.userId,
    };

    try {
      const session = await mongoose.startSession();
      let created: ProductVariantDocument | null = null;
      try {
        await session.withTransaction(async () => {
          if (input.isDefault) await unsetOtherDefaults(product._id);
          const docs = await ProductVariant.create([docPayload], { session });
          created = docs[0] ?? null;
        });
      } finally {
        await session.endSession();
      }

      if (!created) {
        throw new AppError('Failed to create product variant.', 500, PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES);
      }

      return toVariantDetail(created, product);
    } catch (err) {
      mapMongoDuplicateError(err);
      throw err;
    }
  },

  async update(
    productId: string,
    variantId: string,
    input: UpdateProductVariantInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductVariantDetail> {
    const product = await loadActiveProduct(productId);
    const variant = await findVariantForProduct(product._id, variantId);

    if (input.attributes !== undefined) {
      const spec = await loadActiveSpecificationForProduct(product);
      const nextAttributes = validateVariantAttributes(spec.attributes, input.attributes, {
        allowInactiveKeys: new Set(Object.keys(variant.attributes ?? {})),
      });
      if (buildAttributeCombinationHash(nextAttributes) !== variant.attributeCombinationHash) {
        throw new AppError(
          'Variant attributes cannot be changed after creation.',
          400,
          PRODUCT_VARIANT_ERROR_CODES.IMMUTABLE_ATTRIBUTES
        );
      }
    }

    if (input.variantName !== undefined) variant.variantName = input.variantName;
    if (input.sortOrder !== undefined) variant.sortOrder = input.sortOrder;
    if (input.status !== undefined) {
      variant.status = input.status;
      if (input.status === 'inactive') variant.isDefault = false;
    }
    if (input.isDefault !== undefined) {
      variant.isDefault = input.isDefault;
      if (input.isDefault) await unsetOtherDefaults(product._id, variant._id);
    }

    variant.updatedBy = audit.userId;
    await variant.save();
    return toVariantDetail(variant, product);
  },

  async setStatus(
    productId: string,
    variantId: string,
    status: VariantStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductVariantDetail> {
    const product = await loadActiveProduct(productId);
    const variant = await findVariantForProduct(product._id, variantId);
    variant.status = status;
    if (status === 'inactive') variant.isDefault = false;
    variant.updatedBy = audit.userId;
    await variant.save();
    return toVariantDetail(variant, product);
  },

  async setDefault(
    productId: string,
    variantId: string,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductVariantDetail> {
    const product = await loadActiveProduct(productId);
    const variant = await findVariantForProduct(product._id, variantId);
    if (variant.status !== 'active') {
      throw new AppError(
        'Only active variants can be set as default.',
        400,
        PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
      );
    }
    await unsetOtherDefaults(product._id, variant._id);
    variant.isDefault = true;
    variant.updatedBy = audit.userId;
    await variant.save();
    return toVariantDetail(variant, product);
  },

  async softDelete(
    productId: string,
    variantId: string,
    audit: { userId: Types.ObjectId }
  ): Promise<void> {
    const product = await loadActiveProduct(productId);
    const variant = await findVariantForProduct(product._id, variantId);
    variant.isDeleted = true;
    variant.status = 'inactive';
    variant.isDefault = false;
    variant.updatedBy = audit.userId;
    await variant.save();
  },
};