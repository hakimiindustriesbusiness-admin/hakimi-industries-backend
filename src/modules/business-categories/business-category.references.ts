import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { BusinessContact } from '../business-contacts/business-contact.model.js';

/** True when any non-deleted business contact uses this category. */
export async function isBusinessCategoryReferencedByActiveContact(
  categoryId: string
): Promise<boolean> {
  const objectId = assertValidObjectId(categoryId, 'id');
  const count = await BusinessContact.countDocuments({
    businessCategoryId: objectId,
    isDeleted: false,
  });
  return count > 0;
}