import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { Enquiry } from '../enquiries/enquiry.model.js';

/** Return true if a non-deleted enquiry references this contact. */
export async function isBusinessContactReferencedByEnquiry(contactId: string): Promise<boolean> {
  const objectId = assertValidObjectId(contactId, 'contactId');
  const count = await Enquiry.countDocuments({ clientId: objectId, isDeleted: false });
  return count > 0;
}