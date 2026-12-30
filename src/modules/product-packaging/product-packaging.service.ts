import type { Types } from 'mongoose';
import { objectStorage } from '../storage/object-storage.service.js';
import { AppError } from '../../shared/errors/AppError.js';
import { buildPaginationMeta, parsePagination } from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { catalogListSort } from '../../shared/utils/catalogListSort.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import { generateNextPackagingCode } from './product-packaging.code.js';
import {
  PRODUCT_PACKAGING_ERROR_CODES,
  type PackagingStatus,
} from './product-packaging.constants.js';
import {
  isPackagingLockedByQuotation,
  normalizePackagingOption,
  resolvePackagingType,
  resolvePackagingUnit,
} from './product-packaging.helpers.js';
import { normalizePackagingImageInput } from './product-packaging.image.js';
import { toAdminProductPackaging, toPublicPackagingOption } from './product-packaging.mapper.js';
import { ProductPackaging, type ProductPackagingDocument } from './product-packaging.model.js';
import type { AdminProductPackaging, PublicPackagingOption } from './product-packaging.types.js';
import type {
  CreateProductPackagingInput,
  UpdateProductPackagingInput,
} from './product-packaging.validation.js';

async function findById(id: string): Promise<ProductPackagingDocument> {
  const objectId = assertValidObjectId(id, 'id');
  const doc = await ProductPackaging.findById(objectId);
  if (!doc) {
    throw new AppError('Packaging not found.', 404, PRODUCT_PACKAGING_ERROR_CODES.NOT_FOUND);
  }
  return doc;
}

async function resolveNextSortOrder(): Promise<number> {
  const top = await ProductPackaging.findOne()
    .sort({ sortOrder: -1 })
    .select('sortOrder')
    .lean();
  return Math.min(Math.max((top?.sortOrder ?? 0) + 1, 1), 9999);
}

function mapMongoDuplicate(err: unknown): never {
  if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
    const message = String((err as { message?: string }).message ?? '');
    if (message.includes('packagingOptionNormalized')) {
      throw new AppError(
        'This packaging option already exists.',
        409,
        PRODUCT_PACKAGING_ERROR_CODES.DUPLICATE_OPTION
      );
    }
    throw new AppError(
      'Duplicate packaging code.',
      409,
      PRODUCT_PACKAGING_ERROR_CODES.DUPLICATE_OPTION
    );
  }
  throw err;
}

async function assertNotLocked(packagingId: string, action: string): Promise<void> {
  if (await isPackagingLockedByQuotation(packagingId)) {
    throw new AppError(
      `Packaging cannot be ${action} because it is referenced by a finalized quotation.`,
      409,
      PRODUCT_PACKAGING_ERROR_CODES.LOCKED
    );
  }
}

export const productPackagingService = {
  async create(
    input: CreateProductPackagingInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductPackaging> {
    const packagingType = resolvePackagingType(input.packagingType, input.customPackagingType);
    const unit = resolvePackagingUnit(input.unit, input.customUnit);
    const packagingImage = normalizePackagingImageInput(input.packagingImage);
    const packagingOption = input.packagingOption.trim();
    const packagingOptionNormalized = normalizePackagingOption(packagingOption);

    const doc = new ProductPackaging({
      packagingCode: await generateNextPackagingCode(),
      packagingOption,
      packagingOptionNormalized,
      packagingType: packagingType.packagingType,
      customPackagingType: packagingType.customPackagingType,
      quantity: input.quantity,
      unit: unit.unit,
      customUnit: unit.customUnit,
      packagingImage,
      sortOrder: input.sortOrder !== undefined ? input.sortOrder : await resolveNextSortOrder(),
      status: input.status ?? 'active',
      showOnClient: input.showOnClient ?? false,
      isStandard: input.isStandard ?? false,
      createdBy: audit.userId,
      updatedBy: audit.userId,
    });

    try {
      await doc.save();
    } catch (err) {
      mapMongoDuplicate(err);
    }

    return toAdminProductPackaging(doc);
  },

  async list(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    packagingType?: string;
    unit?: string;
    status?: PackagingStatus;
    showOnClient?: boolean;
  }): Promise<{ items: AdminProductPackaging[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;
    if (query.showOnClient !== undefined) filter.showOnClient = query.showOnClient;
    if (query.packagingType) filter.packagingType = query.packagingType;
    if (query.unit) filter.unit = query.unit;

    if (query.search?.trim()) {
      const term = escapeRegexLiteral(query.search.trim());
      if (term) {
        filter.$or = [
          { packagingCode: { $regex: term, $options: 'i' } },
          { packagingOption: { $regex: term, $options: 'i' } },
        ];
      }
    }

    const [totalItems, rows] = await Promise.all([
      ProductPackaging.countDocuments(filter),
      ProductPackaging.find(filter)
        .sort(catalogListSort('packagingOption'))
        .skip(skip)
        .limit(perPage),
    ]);

    return {
      items: rows.map(toAdminProductPackaging),
      pagination: buildPaginationMeta(totalItems, page, perPage),
    };
  },

  /** Admin pickers — `status: active` only. */
  async listActiveForAdmin(): Promise<PublicPackagingOption[]> {
    const rows = await ProductPackaging.find({ status: 'active' }).sort(
      catalogListSort('packagingOption')
    );
    return rows.map(toPublicPackagingOption);
  },

  /** Client / quotation UI — must be active and `showOnClient`. */
  async listForClient(): Promise<PublicPackagingOption[]> {
    const rows = await ProductPackaging.find({
      status: 'active',
      showOnClient: true,
    }).sort(catalogListSort('packagingOption'));
    return rows.map(toPublicPackagingOption);
  },

  async getById(id: string): Promise<AdminProductPackaging> {
    return toAdminProductPackaging(await findById(id));
  },

  async update(
    id: string,
    input: UpdateProductPackagingInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductPackaging> {
    const doc = await findById(id);
    await assertNotLocked(id, 'modified');

    const previousImageKey = doc.packagingImage.key;
    let deletePreviousImage = false;

    if (input.packagingType !== undefined || input.customPackagingType !== undefined) {
      const resolved = resolvePackagingType(
        input.packagingType ?? doc.packagingType,
        input.customPackagingType ?? doc.customPackagingType
      );
      doc.packagingType = resolved.packagingType;
      doc.customPackagingType = resolved.customPackagingType;
    }

    if (input.unit !== undefined || input.customUnit !== undefined) {
      const resolved = resolvePackagingUnit(input.unit ?? doc.unit, input.customUnit ?? doc.customUnit);
      doc.unit = resolved.unit;
      doc.customUnit = resolved.customUnit;
    }

    if (input.packagingOption !== undefined) {
      doc.packagingOption = input.packagingOption.trim();
      doc.packagingOptionNormalized = normalizePackagingOption(doc.packagingOption);
    }

    if (input.quantity !== undefined) doc.quantity = input.quantity;
    if (input.sortOrder !== undefined) doc.sortOrder = input.sortOrder;
    if (input.status !== undefined) doc.status = input.status;
    if (input.showOnClient !== undefined) doc.showOnClient = input.showOnClient;
    if (input.isStandard !== undefined) doc.isStandard = input.isStandard;

    if (input.packagingImage !== undefined) {
      const nextImage = normalizePackagingImageInput(input.packagingImage);
      if (nextImage.key !== previousImageKey) {
        doc.packagingImage = nextImage;
        deletePreviousImage = true;
      }
    }

    doc.updatedBy = audit.userId;

    try {
      await doc.save();
    } catch (err) {
      mapMongoDuplicate(err);
    }

    if (deletePreviousImage && previousImageKey !== doc.packagingImage.key) {
      try {
        await objectStorage.deleteObject(previousImageKey);
      } catch {
        /* ignore */
      }
    }

    return toAdminProductPackaging(doc);
  },

  async setStatus(
    id: string,
    status: PackagingStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductPackaging> {
    const doc = await findById(id);
    await assertNotLocked(id, 'updated');
    doc.status = status;
    doc.updatedBy = audit.userId;
    await doc.save();
    return toAdminProductPackaging(doc);
  },

  async setShowOnClient(
    id: string,
    showOnClient: boolean,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProductPackaging> {
    const doc = await findById(id);
    await assertNotLocked(id, 'updated');
    doc.showOnClient = showOnClient;
    doc.updatedBy = audit.userId;
    await doc.save();
    return toAdminProductPackaging(doc);
  },

  async softDelete(id: string, audit: { userId: Types.ObjectId }): Promise<void> {
    const doc = await findById(id);
    await assertNotLocked(id, 'deleted');
    doc.isDeleted = true;
    doc.status = 'inactive';
    doc.updatedBy = audit.userId;
    await doc.save();
  },
};