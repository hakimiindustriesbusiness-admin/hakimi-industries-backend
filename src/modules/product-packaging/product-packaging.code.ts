import { ProductPackaging } from './product-packaging.model.js';

const PREFIX = 'HK-PKG';

/** Packaging: `HK-PKG-0001`, `HK-PKG-0002`, … */
export async function generateNextPackagingCode(): Promise<string> {
  const rows = await ProductPackaging.find({
    packagingCode: { $regex: `^${PREFIX}-\\d+$` },
  })
    .select('packagingCode')
    .setOptions({ includeDeleted: true })
    .lean();

  let max = 0;
  for (const row of rows) {
    const suffix = row.packagingCode.slice(PREFIX.length + 1);
    const n = Number.parseInt(suffix, 10);
    if (!Number.isNaN(n)) {
      max = Math.max(max, n);
    }
  }

  return `${PREFIX}-${String(max + 1).padStart(4, '0')}`;
}