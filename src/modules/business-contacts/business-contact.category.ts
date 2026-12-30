import type { Types } from 'mongoose';
import { BusinessCategory } from '../business-categories/business-category.model.js';
import { BUSINESS_CATEGORY_ERROR_CODES } from '../business-categories/business-category.constants.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import type { BusinessCategorySummary } from './business-contact.types.js';
import { BUSINESS_CONTACT_ERROR_CODES } from './business-contact.constants.js';

type CategoryLean = {
  _id: Types.ObjectId;
  categoryCode: string;
  name?: string;
  categoryName?: string;
  status: string;
  isDeleted: boolean;
};

function toCategorySummary(doc: CategoryLean): BusinessCategorySummary {
  return {
    _id: doc._id,
    categoryCode: doc.categoryCode,
    name: (doc.name ?? doc.categoryName ?? '').trim(),
    status: doc.status,
  };
}

/** For create / category change — must exist, not deleted, and active. */
export async function loadActiveBusinessCategoryForAssignment(
  categoryId: string
): Promise<BusinessCategorySummary> {
  const objectId = assertValidObjectId(categoryId, 'businessCategoryId');
  const doc = await BusinessCategory.findById(objectId).lean<CategoryLean>();
  if (!doc || doc.isDeleted) {
    throw new AppError(
      'Business category not found.',
      400,
      BUSINESS_CONTACT_ERROR_CODES.INVALID_CATEGORY
    );
  }
  if (doc.status !== 'active') {
    throw new AppError(
      'Only active business categories can be assigned to contacts.',
      400,
      BUSINESS_CONTACT_ERROR_CODES.INACTIVE_CATEGORY
    );
  }
  const name = (doc.name ?? doc.categoryName ?? '').trim();
  if (!name) {
    throw new AppError(
      'Business category is invalid.',
      400,
      BUSINESS_CATEGORY_ERROR_CODES.NOT_FOUND
    );
  }
  return toCategorySummary(doc);
}

/** For read APIs — includes inactive categories for historical assignments. */
export async function loadBusinessCategorySummary(
  categoryId: Types.ObjectId
): Promise<BusinessCategorySummary | null> {
  const doc = await BusinessCategory.findById(categoryId).lean<CategoryLean>();
  if (!doc || doc.isDeleted) {
    return null;
  }
  const name = (doc.name ?? doc.categoryName ?? '').trim();
  if (!name) return null;
  return toCategorySummary(doc);
}