import { BUSINESS_CONTACT_CODE_PREFIX } from './business-contact.constants.js';
import { BusinessContact } from './business-contact.model.js';

const PREFIX = BUSINESS_CONTACT_CODE_PREFIX;

/** `HK-BC-0001`, `HK-BC-0002`, … (never reused after soft delete). */
export async function generateNextBusinessContactCode(): Promise<string> {
  const rows = await BusinessContact.find({
    contactCode: { $regex: `^${PREFIX}-\\d+$` },
  })
    .select('contactCode')
    .setOptions({ includeDeleted: true })
    .lean();

  let max = 0;
  for (const row of rows) {
    const suffix = row.contactCode.slice(PREFIX.length + 1);
    const n = Number.parseInt(suffix, 10);
    if (!Number.isNaN(n)) {
      max = Math.max(max, n);
    }
  }

  return `${PREFIX}-${String(max + 1).padStart(4, '0')}`;
}