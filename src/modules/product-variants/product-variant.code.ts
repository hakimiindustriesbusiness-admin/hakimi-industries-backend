import { ProductVariant } from './product-variant.model.js';

const PREFIX = 'VK';
const CODE_PATTERN = new RegExp(`^${PREFIX}-\\d+$`, 'i');

/** Variants: `VK-001`, `VK-002`, … (short, globally unique). */
export async function generateNextVariantCode(): Promise<string> {
  const rows = await ProductVariant.find({
    variantCode: { $regex: `^${PREFIX}-\\d+$` },
  })
    .select('variantCode')
    .setOptions({ includeDeleted: true })
    .lean();

  let max = 0;
  for (const row of rows) {
    const suffix = row.variantCode.slice(PREFIX.length + 1);
    const n = Number.parseInt(suffix, 10);
    if (!Number.isNaN(n)) {
      max = Math.max(max, n);
    }
  }

  return `${PREFIX}-${String(max + 1).padStart(3, '0')}`;
}

export function isVariantCode(value: string): boolean {
  return CODE_PATTERN.test(value.trim());
}

export function normalizeVariantCode(value: string): string {
  return value.trim().toUpperCase();
}