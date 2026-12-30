import type { Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { buildPaginationMeta, parsePagination } from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import { catalogListSort } from '../../shared/utils/catalogListSort.js';
import {
  BUSINESS_CATEGORY_ERROR_CODES,
  type BusinessCategoryListSortField,
  type BusinessCategoryStatus,
} from './business-category.constants.js';
import { generateNextBusinessCategoryCode } from './business-category.code.js';
import { normalizeBusinessCategoryName } from './business-category.helpers.js';
import { toAdminBusinessCategory, toBusinessCategoryDropdownOption } from './business-category.mapper.js';
import { BusinessCategory, type BusinessCategoryDocument } from './business-category.model.js';
import { isBusinessCategoryReferencedByActiveContact } from './business-category.references.js';
import type { AdminBusinessCategory, BusinessCategoryDropdownOption } from './business-category.types.js';
import type {
  CreateBusinessCategoryInput,
  UpdateBusinessCategoryInput,
} from './business-category.validation.js';

async function assertNameAvailable(
  nameNormalized: string,
  excludeId?: Types.ObjectId
): Promise<void> {
  const filter: Record<string, unknown> = {
    $or: [{ nameNormalized }, { categoryNameNormalized: nameNormalized }],
    isDeleted: false,
  };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }
  const existing = await BusinessCategory.findOne(filter).setOptions({ includeDeleted: false });
  if (existing) {
    throw new AppError(
      'A business category with this name already exists.',
      409,
      BUSINESS_CATEGORY_ERROR_CODES.DUPLICATE_NAME
    );
  }
}

async function findById(id: string): Promise<BusinessCategoryDocument> {
  const objectId = assertValidObjectId(id, 'id');
  const doc = await BusinessCategory.findById(objectId);
  if (!doc) {
    throw new AppError(
      'Business category not found.',
      404,
      BUSINESS_CATEGORY_ERROR_CODES.NOT_FOUND
    );
  }
  return doc;
}

function mapMongoDuplicate(err: unknown): never {
  if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
    const message = String((err as { message?: string }).message ?? '');
    if (message.includes('nameNormalized') || message.includes('categoryNameNormalized')) {
      throw new AppError(
        'A business category with this name already exists.',
        409,
        BUSINESS_CATEGORY_ERROR_CODES.DUPLICATE_NAME
      );
    }
    throw new AppError(
      'Duplicate category code.',
      409,
      BUSINESS_CATEGORY_ERROR_CODES.DUPLICATE_CODE
    );
  }
  throw err;
}

function buildListSort(
  sortBy: BusinessCategoryListSortField,
  direction: 'asc' | 'desc'
): Record<string, 1 | -1> {
  if (sortBy === 'sortOrder') {
    return { sortOrder: 1, createdAt: -1, name: 1, _id: 1 };
  }
  const primary = direction === 'desc' ? -1 : 1;
  return { [sortBy]: primary, name: 1, _id: 1 };
}

export const businessCategoryService = {
  async create(
    input: CreateBusinessCategoryInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminBusinessCategory> {
    const name = input.name.trim();
    const nameNormalized = normalizeBusinessCategoryName(name);
    await assertNameAvailable(nameNormalized);

    const doc = new BusinessCategory({
      categoryCode: await generateNextBusinessCategoryCode(),
      name,
      nameNormalized,
      description: input.description,
      sortOrder: input.sortOrder,
      status: input.status,
      createdBy: audit.userId,
      updatedBy: audit.userId,
    });

    try {
      await doc.save();
    } catch (err) {
      mapMongoDuplicate(err);
    }

    return toAdminBusinessCategory(doc);
  },

  async list(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    status?: BusinessCategoryStatus;
    sortBy?: BusinessCategoryListSortField;
    direction?: 'asc' | 'desc';
  }): Promise<{ items: AdminBusinessCategory[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;

    if (query.search?.trim()) {
      const term = escapeRegexLiteral(query.search.trim());
      if (term) {
        filter.$or = [
          { name: { $regex: term, $options: 'i' } },
          { categoryCode: { $regex: term, $options: 'i' } },
          { description: { $regex: term, $options: 'i' } },
        ];
      }
    }

    const sortBy = query.sortBy ?? 'sortOrder';
    const direction = query.direction ?? 'asc';
    const sort = buildListSort(sortBy, direction);

    const [totalItems, rows] = await Promise.all([
      BusinessCategory.countDocuments(filter),
      BusinessCategory.find(filter).sort(sort).skip(skip).limit(perPage),
    ]);

    return {
      items: rows.map(toAdminBusinessCategory),
      pagination: buildPaginationMeta(totalItems, page, perPage),
    };
  },

  async listActive(): Promise<BusinessCategoryDropdownOption[]> {
    const rows = await BusinessCategory.find({ status: 'active' }).sort(
      catalogListSort('name')
    );
    return rows.map(toBusinessCategoryDropdownOption);
  },

  async getById(id: string): Promise<AdminBusinessCategory> {
    return toAdminBusinessCategory(await findById(id));
  },

  async update(
    id: string,
    input: UpdateBusinessCategoryInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminBusinessCategory> {
    const doc = await findById(id);

    if (input.name !== undefined) {
      const nextName = input.name.trim();
      const nextNormalized = normalizeBusinessCategoryName(nextName);
      await assertNameAvailable(nextNormalized, doc._id);
      doc.name = nextName;
      doc.nameNormalized = nextNormalized;
    }
    if (input.description !== undefined) doc.description = input.description;
    if (input.sortOrder !== undefined) doc.sortOrder = input.sortOrder;
    if (input.status !== undefined) doc.status = input.status;

    doc.updatedBy = audit.userId;

    try {
      await doc.save();
    } catch (err) {
      mapMongoDuplicate(err);
    }

    return toAdminBusinessCategory(doc);
  },

  async setStatus(
    id: string,
    status: BusinessCategoryStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminBusinessCategory> {
    const doc = await findById(id);
    doc.status = status;
    doc.updatedBy = audit.userId;
    await doc.save();
    return toAdminBusinessCategory(doc);
  },

  async softDelete(id: string, audit: { userId: Types.ObjectId }): Promise<void> {
    const doc = await findById(id);

    if (await isBusinessCategoryReferencedByActiveContact(id)) {
      throw new AppError(
        'This business category cannot be deleted because it is referenced by one or more active business contacts.',
        409,
        BUSINESS_CATEGORY_ERROR_CODES.REFERENCED
      );
    }

    doc.isDeleted = true;
    doc.status = 'inactive';
    doc.updatedBy = audit.userId;
    await doc.save();
  },
};