import type { Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { buildPaginationMeta, parsePagination } from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import {
  BUSINESS_CONTACT_ERROR_CODES,
  type BusinessContactListSortField,
  type BusinessContactStatus,
} from './business-contact.constants.js';
import {
  loadActiveBusinessCategoryForAssignment,
  loadBusinessCategorySummary,
} from './business-contact.category.js';
import { generateNextBusinessContactCode } from './business-contact.code.js';
import { toAdminBusinessContact, toBusinessContactPickerOption } from './business-contact.mapper.js';
import { BusinessContact, type BusinessContactDocument } from './business-contact.model.js';
import { isBusinessContactReferencedByEnquiry } from './business-contact.references.js';
import type { AdminBusinessContact, BusinessContactPickerOption } from './business-contact.types.js';
import type {
  CreateBusinessContactInput,
  UpdateBusinessContactInput,
} from './business-contact.validation.js';

async function findById(id: string): Promise<BusinessContactDocument> {
  const objectId = assertValidObjectId(id, 'id');
  const doc = await BusinessContact.findById(objectId);
  if (!doc) {
    throw new AppError(
      'Business contact not found.',
      404,
      BUSINESS_CONTACT_ERROR_CODES.NOT_FOUND
    );
  }
  return doc;
}

function mapMongoDuplicate(err: unknown): never {
  if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
    throw new AppError(
      'Duplicate contact code.',
      409,
      BUSINESS_CONTACT_ERROR_CODES.DUPLICATE_CODE
    );
  }
  throw err;
}

async function mapDocToAdmin(doc: BusinessContactDocument): Promise<AdminBusinessContact> {
  const category =
    (await loadBusinessCategorySummary(doc.businessCategoryId)) ?? {
      _id: doc.businessCategoryId,
      categoryCode: '',
      name: 'Unknown category',
      status: 'inactive',
    };
  return toAdminBusinessContact(doc, category);
}

function buildListSort(
  sortBy: BusinessContactListSortField,
  direction: 'asc' | 'desc'
): Record<string, 1 | -1> {
  const primary = direction === 'desc' ? -1 : 1;
  if (sortBy === 'createdAt') {
    return { createdAt: -1, contactName: 1, _id: 1 };
  }
  return { [sortBy]: primary, createdAt: -1, _id: 1 };
}

export const businessContactService = {
  async create(
    input: CreateBusinessContactInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminBusinessContact> {
    const category = await loadActiveBusinessCategoryForAssignment(input.businessCategoryId);

    const doc = new BusinessContact({
      contactCode: await generateNextBusinessContactCode(),
      contactName: input.contactName,
      phoneNumber: input.phoneNumber,
      email: input.email,
      businessCategoryId: category._id,
      status: input.status,
      createdBy: audit.userId,
      updatedBy: audit.userId,
    });

    try {
      await doc.save();
    } catch (err) {
      mapMongoDuplicate(err);
    }

    return toAdminBusinessContact(doc, category);
  },

  async list(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    businessCategoryId?: string;
    status?: BusinessContactStatus;
    sortBy?: BusinessContactListSortField;
    direction?: 'asc' | 'desc';
  }): Promise<{ items: AdminBusinessContact[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;
    if (query.businessCategoryId) {
      filter.businessCategoryId = assertValidObjectId(query.businessCategoryId, 'businessCategoryId');
    }

    if (query.search?.trim()) {
      const term = escapeRegexLiteral(query.search.trim());
      if (term) {
        filter.$or = [
          { contactCode: { $regex: term, $options: 'i' } },
          { contactName: { $regex: term, $options: 'i' } },
          { phoneNumber: { $regex: term, $options: 'i' } },
          { email: { $regex: term, $options: 'i' } },
        ];
      }
    }

    const sortBy = query.sortBy ?? 'createdAt';
    const direction = query.direction ?? 'desc';
    const sort = buildListSort(sortBy, direction);

    const [totalItems, rows] = await Promise.all([
      BusinessContact.countDocuments(filter),
      BusinessContact.find(filter).sort(sort).skip(skip).limit(perPage),
    ]);

    const items: AdminBusinessContact[] = [];
    for (const row of rows) {
      items.push(await mapDocToAdmin(row));
    }

    return {
      items,
      pagination: buildPaginationMeta(totalItems, page, perPage),
    };
  },

  async listActive(query: {
    businessCategoryId?: string;
  }): Promise<BusinessContactPickerOption[]> {
    const filter: Record<string, unknown> = { status: 'active' };
    if (query.businessCategoryId) {
      filter.businessCategoryId = assertValidObjectId(query.businessCategoryId, 'businessCategoryId');
    }
    const rows = await BusinessContact.find(filter).sort({ contactName: 1, contactCode: 1 });
    const items: BusinessContactPickerOption[] = [];
    for (const row of rows) {
      const mapped = await mapDocToAdmin(row);
      items.push(toBusinessContactPickerOption(mapped));
    }
    return items;
  },

  async getById(id: string): Promise<AdminBusinessContact> {
    return mapDocToAdmin(await findById(id));
  },

  async update(
    id: string,
    input: UpdateBusinessContactInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminBusinessContact> {
    const doc = await findById(id);

    if (input.contactName !== undefined) doc.contactName = input.contactName;
    if (input.phoneNumber !== undefined) doc.phoneNumber = input.phoneNumber;
    if (input.email !== undefined) doc.email = input.email;
    if (input.status !== undefined) doc.status = input.status;

    if (input.businessCategoryId !== undefined) {
      const category = await loadActiveBusinessCategoryForAssignment(input.businessCategoryId);
      doc.businessCategoryId = category._id;
    }

    doc.updatedBy = audit.userId;

    try {
      await doc.save();
    } catch (err) {
      mapMongoDuplicate(err);
    }

    return mapDocToAdmin(doc);
  },

  async setStatus(
    id: string,
    status: BusinessContactStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminBusinessContact> {
    const doc = await findById(id);
    doc.status = status;
    doc.updatedBy = audit.userId;
    await doc.save();
    return mapDocToAdmin(doc);
  },

  async softDelete(id: string, audit: { userId: Types.ObjectId }): Promise<void> {
    const doc = await findById(id);

    if (await isBusinessContactReferencedByEnquiry(id)) {
      throw new AppError(
        'This business contact cannot be deleted because it is referenced by an enquiry.',
        409,
        BUSINESS_CONTACT_ERROR_CODES.REFERENCED
      );
    }

    doc.isDeleted = true;
    doc.status = 'inactive';
    doc.updatedBy = audit.userId;
    await doc.save();
  },
};