import { Product } from './product.model.js';

/** Products: `PR-001`, `PR-002`, … */
export async function generateNextProductCode(): Promise<string> {
  const prefix = 'PR';
  const rows = await Product.find({
    productCode: { $regex: `^${prefix}-\\d+$` },
  })
    .select('productCode')
    .setOptions({ includeDeleted: true })
    .lean();

  let max = 0;
  for (const row of rows) {
    const suffix = row.productCode.slice(prefix.length + 1);
    const n = Number.parseInt(suffix, 10);
    if (!Number.isNaN(n)) {
      max = Math.max(max, n);
    }
  }

  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

const PRODUCT_CODE_PARAM_PATTERN = /^PR-\d+$/i;

export function isProductCode(value: string): boolean {
  return PRODUCT_CODE_PARAM_PATTERN.test(value.trim());
}

export function normalizeProductCode(value: string): string {
  return value.trim().toUpperCase();
}