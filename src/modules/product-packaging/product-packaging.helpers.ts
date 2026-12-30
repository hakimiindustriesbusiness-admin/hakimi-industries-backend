import {
  PACKAGING_TYPES,
  PACKAGING_UNITS,
  PRODUCT_PACKAGING_ERROR_CODES,
  type PackagingType,
  type PackagingUnit,
} from './product-packaging.constants.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';

const typeLookup = new Map(PACKAGING_TYPES.map((t) => [t.toLowerCase(), t]));
const unitLookup = new Map(PACKAGING_UNITS.map((u) => [u.toLowerCase(), u]));

export function normalizePackagingOption(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function resolvePackagingType(
  raw: string,
  customPackagingType?: string
): { packagingType: PackagingType; customPackagingType?: string } {
  const canonical = typeLookup.get(raw.trim().toLowerCase());
  if (!canonical) {
    throw new AppError('Invalid packaging type.', 400, PRODUCT_PACKAGING_ERROR_CODES.INVALID_TYPE);
  }
  if (canonical === 'Other') {
    const custom = customPackagingType?.trim();
    if (!custom) {
      throw new AppError(
        'customPackagingType is required when packagingType is Other.',
        400,
        PRODUCT_PACKAGING_ERROR_CODES.INVALID_TYPE
      );
    }
    return { packagingType: canonical, customPackagingType: custom };
  }
  return { packagingType: canonical };
}

export function resolvePackagingUnit(
  raw: string,
  customUnit?: string
): { unit: PackagingUnit; customUnit?: string } {
  const canonical = unitLookup.get(raw.trim().toLowerCase());
  if (!canonical) {
    throw new AppError('Invalid packaging unit.', 400, PRODUCT_PACKAGING_ERROR_CODES.INVALID_UNIT);
  }
  if (canonical === 'other') {
    const custom = customUnit?.trim();
    if (!custom) {
      throw new AppError(
        'customUnit is required when unit is other.',
        400,
        PRODUCT_PACKAGING_ERROR_CODES.INVALID_UNIT
      );
    }
    return { unit: canonical, customUnit: custom };
  }
  return { unit: canonical };
}

/** True when packaging is referenced on a non-draft, non-cancelled quotation. */
export async function isPackagingLockedByQuotation(packagingId: string): Promise<boolean> {
  const { Quotation } = await import('../quotations/quotation.model.js');
  const objectId = assertValidObjectId(packagingId, 'packagingId');
  const hit = await Quotation.findOne({
    isDeleted: false,
    status: { $in: ['sent', 'accepted', 'rejected', 'expired'] },
    'items.packagingId': objectId,
  })
    .select('_id')
    .lean();
  return Boolean(hit);
}