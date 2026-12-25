import { Category } from './category.model.js';

/** Main categories: `CA-001`, `CA-002`, … Subcategories: `SC-001`, `SC-002`, … */
export async function generateNextCategoryCode(isSubcategory: boolean): Promise<string> {
  const prefix = isSubcategory ? 'SC' : 'CA';
  const rows = await Category.find({
    code: { $regex: `^${prefix}-\\d+$` },
  })
    .select('code')
    .setOptions({ includeDeleted: true })
    .lean();

  let max = 0;
  for (const row of rows) {
    const suffix = row.code.slice(prefix.length + 1);
    const n = Number.parseInt(suffix, 10);
    if (!Number.isNaN(n)) {
      max = Math.max(max, n);
    }
  }

  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

const CODE_PARAM_PATTERN = /^(CA|SC)-\d+$/i;

export function isCategoryCode(value: string): boolean {
  return CODE_PARAM_PATTERN.test(value.trim());
}

export function normalizeCategoryCode(value: string): string {
  return value.trim().toUpperCase();
}