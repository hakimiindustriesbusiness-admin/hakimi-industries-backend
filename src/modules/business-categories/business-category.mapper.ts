import type { BusinessCategoryDocument } from './business-category.model.js';
import type {
  AdminBusinessCategory,
  BusinessCategoryDropdownOption,
} from './business-category.types.js';

export function toAdminBusinessCategory(doc: BusinessCategoryDocument): AdminBusinessCategory {
  return {
    _id: doc._id,
    categoryCode: doc.categoryCode,
    name: doc.name,
    description: doc.description,
    sortOrder: doc.sortOrder ?? 1,
    status: doc.status,
    isDeleted: doc.isDeleted,
    createdBy: doc.createdBy,
    updatedBy: doc.updatedBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function toBusinessCategoryDropdownOption(
  doc: BusinessCategoryDocument
): BusinessCategoryDropdownOption {
  const base = toAdminBusinessCategory(doc);
  return {
    _id: base._id,
    categoryCode: base.categoryCode,
    name: base.name,
    description: base.description,
    sortOrder: base.sortOrder,
    status: base.status,
  };
}