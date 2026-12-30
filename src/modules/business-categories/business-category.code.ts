import { BUSINESS_CATEGORY_CODE_PREFIX } from './business-category.constants.js';
import { BusinessCategory } from './business-category.model.js';

const PREFIX = BUSINESS_CATEGORY_CODE_PREFIX;

/** `HK-BCAT-0001`, `HK-BCAT-0002`, … (never reused after soft delete). */
export async function generateNextBusinessCategoryCode(): Promise<string> {
  const rows = await BusinessCategory.find({
    categoryCode: { $regex: `^${PREFIX}-\\d+$` },
  })
    .select('categoryCode')
    .setOptions({ includeDeleted: true })
    .lean();

  let max = 0;
  for (const row of rows) {
    const suffix = row.categoryCode.slice(PREFIX.length + 1);
    const n = Number.parseInt(suffix, 10);
    if (!Number.isNaN(n)) {
      max = Math.max(max, n);
    }
  }

  return `${PREFIX}-${String(max + 1).padStart(4, '0')}`;
}