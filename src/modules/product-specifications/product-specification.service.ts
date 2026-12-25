import type { Types } from 'mongoose';
import { Category, type CategoryDocument } from '../categories/category.model.js';
import {
  ProductSpecification,
  type ProductSpecificationDocument,
} from './product-specification.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import {
  PRODUCT_SPECIFICATION_ERROR_CODES,
  type SpecificationStatus,
} from './product-specification.constants.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import { validateAndNormalizeAttributes } from './product-specification.attributes.js';
import { toAdminProductSpecification } from './product-specification.mapper.js';
import type { AdminProductSpecification } from './product-specification.types.js';
import type {
  CreateProductSpecificationInput,
  UpdateProductSpecificationInput,
} from './product-specification.validation.js';

async function loadMainCategory(categoryId: Types.ObjectId): Promise<CategoryDocument> {
  const category = await Category.findById(categoryId);
  if (!category) {
    throw new AppError('Main category not found.', 400, PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_CATEGORY);
  }
  if (category.parentId != null) {
    throw new AppError(
      'categoryId must reference a main category, not a subcategory.',
      400,
      PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_CATEGORY
    );
  }
  return category;
}

async function assertCategoryAndSubcategory(
  categoryId: Types.ObjectId,
  subcategoryId: Types.ObjectId
): Promise<{ category: CategoryDocument; subcategory: CategoryDocument }> {
  const [category, subcategory] = await Promise.all([
    loadMainCategory(categoryId),
    Category.findById(subcategoryId),
  ]);

  if (!subcategory) {
    throw new AppError('Subcategory not found.', 400, PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_SUBCATEGORY);
  }
  if (subcategory.parentId == null) {
    throw new AppError(
      'subcategoryId must reference a subcategory, not a main category.',
      400,
      PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_SUBCATEGORY
    );
  }
  if (!subcategory.parentId.equals(category._id)) {
    throw new AppError(
      'subcategoryId does not belong to the given categoryId.',
      400,
      PRODUCT_SPECIFICATION_ERROR_CODES.CATEGORY_MISMATCH
    );
  }

  return { category, subcategory };
}

async function findById(id: string): Promise<ProductSpecificationDocument> {
  const objectId = assertValidObjectId(id, 'id');
  const doc = await ProductSpecification.findById(objectId);
  if (!doc) {
    throw new AppError(
      'Product specification not found.',
      404,
      PRODUCT_SPECIFICATION_ERROR_CODES.NOT_FOUND
    );
  }
  return doc;
}

async function resolveSubcategoryForDoc(
  doc: ProductSpecificationDocument
): Promise<CategoryDocument | null> {
  return Category.findById(doc.subcategoryId);
}

async function resolveCategoryForDoc(
  doc: ProductSpecificationDocument
): Promise<CategoryDocument | null> {
  return Category.findById(doc.categoryId);
}

async function mapDocToAdmin(doc: ProductSpecificationDocument): Promise<AdminProductSpecification> {
  const [subcategory, category] = await Promise.all([
    resolveSubcategoryForDoc(doc),
    resolveCategoryForDoc(doc),
  ]);
  return toAdminProductSpecification(doc, subcategory, category);
}

async function findSubcategoryIdsMatchingSearch(search: string): Promise<Types.ObjectId[]> {
  const term = escapeRegexLiteral(search.trim());
  if (!term) return [];
  const rows = await Category.find({
    parentId: { $ne: null },
    $or: [{ name: { $regex: term, $options: 'i' } }, { code: { $regex: term, $options: 'i' } }],
  }).select('_id');
  return rows.map((r) => r._id);
}

export const productSpecificationService = {
  async create(
    input: CreateProductSpecificationInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductSpecification> {
    const categoryObjectId = assertValidObjectId(input.categoryId, 'categoryId');
    const subcategoryObjectId = assertValidObjectId(input.subcategoryId, 'subcategoryId');
    const { category, subcategory } = await assertCategoryAndSubcategory(
      categoryObjectId,
      subcategoryObjectId
    );

    const existing = await ProductSpecification.findOne({ subcategoryId: subcategoryObjectId });
    if (existing) {
      throw new AppError(
        'A specification configuration already exists for this subcategory.',
        409,
        PRODUCT_SPECIFICATION_ERROR_CODES.DUPLICATE_SUBCATEGORY
      );
    }

    const attributes = validateAndNormalizeAttributes(input.attributes);

    const doc = await ProductSpecification.create({
      categoryId: categoryObjectId,
      subcategoryId: subcategoryObjectId,
      attributes,
      status: input.status ?? 'active',
      createdBy: audit.userId,
      updatedBy: audit.userId,
    });

    return toAdminProductSpecification(doc, subcategory, category);
  },

  async list(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    categoryId?: string;
    subcategoryId?: string;
    status?: SpecificationStatus;
    sort?: 'updatedAt' | 'createdAt' | 'status';
    order?: 'asc' | 'desc';
  }): Promise<{ items: AdminProductSpecification[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.categoryId) {
      filter.categoryId = assertValidObjectId(query.categoryId, 'categoryId');
    }
    if (query.subcategoryId) {
      filter.subcategoryId = assertValidObjectId(query.subcategoryId, 'subcategoryId');
    }
    if (query.status) {
      filter.status = query.status;
    }

    if (query.search?.trim()) {
      const subcategoryIds = await findSubcategoryIdsMatchingSearch(query.search);
      if (subcategoryIds.length === 0) {
        return {
          items: [],
          pagination: buildPaginationMeta(0, page, perPage),
        };
      }
      if (filter.subcategoryId) {
        const requested = filter.subcategoryId as Types.ObjectId;
        if (!subcategoryIds.some((id) => id.equals(requested))) {
          return {
            items: [],
            pagination: buildPaginationMeta(0, page, perPage),
          };
        }
      } else {
        filter.subcategoryId = { $in: subcategoryIds };
      }
    }

    const sortField = query.sort ?? 'updatedAt';
    const sortDir = query.order === 'asc' ? 1 : -1;
    const sort: Record<string, 1 | -1> = { [sortField]: sortDir };

    const [totalItems, rows] = await Promise.all([
      ProductSpecification.countDocuments(filter),
      ProductSpecification.find(filter).sort(sort).skip(skip).limit(perPage),
    ]);

    const items: AdminProductSpecification[] = [];
    for (const row of rows) {
      items.push(await mapDocToAdmin(row));
    }

    return {
      items,
      pagination: buildPaginationMeta(totalItems, page, perPage),
    };
  },

  async getById(id: string): Promise<AdminProductSpecification> {
    const doc = await findById(id);
    return mapDocToAdmin(doc);
  },

  async getBySubcategoryId(subcategoryId: string): Promise<AdminProductSpecification> {
    const objectId = assertValidObjectId(subcategoryId, 'subcategoryId');
    const doc = await ProductSpecification.findOne({ subcategoryId: objectId });
    if (!doc) {
      throw new AppError(
        'Product specification not found for this subcategory.',
        404,
        PRODUCT_SPECIFICATION_ERROR_CODES.NOT_FOUND
      );
    }
    return mapDocToAdmin(doc);
  },

  async update(
    id: string,
    input: UpdateProductSpecificationInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductSpecification> {
    const doc = await findById(id);
    doc.attributes = validateAndNormalizeAttributes(input.attributes);
    if (input.status !== undefined) {
      doc.status = input.status;
    }
    doc.updatedBy = audit.userId;
    await doc.save();
    return mapDocToAdmin(doc);
  },

  async setStatus(
    id: string,
    status: SpecificationStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductSpecification> {
    const doc = await findById(id);
    doc.status = status;
    doc.updatedBy = audit.userId;
    await doc.save();
    return mapDocToAdmin(doc);
  },

  async softDelete(id: string, audit: { userId: Types.ObjectId }): Promise<void> {
    const doc = await findById(id);
    doc.isDeleted = true;
    doc.status = 'inactive';
    doc.updatedBy = audit.userId;
    await doc.save();
  },
};