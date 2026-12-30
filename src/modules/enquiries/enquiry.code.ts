import { ENQUIRY_NUMBER_PREFIX } from './enquiry.constants.js';
import { Enquiry } from './enquiry.model.js';

const PREFIX = ENQUIRY_NUMBER_PREFIX;

export async function generateNextEnquiryNumber(): Promise<string> {
  const rows = await Enquiry.find({
    enquiryNumber: { $regex: `^${PREFIX}-\\d+$` },
  })
    .select('enquiryNumber')
    .setOptions({ includeDeleted: true })
    .lean();

  let max = 0;
  for (const row of rows) {
    const suffix = row.enquiryNumber.slice(PREFIX.length + 1);
    const n = Number.parseInt(suffix, 10);
    if (!Number.isNaN(n)) max = Math.max(max, n);
  }

  return `${PREFIX}-${String(max + 1).padStart(4, '0')}`;
}