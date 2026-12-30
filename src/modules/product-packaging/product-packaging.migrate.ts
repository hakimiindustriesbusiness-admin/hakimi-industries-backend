import { ProductPackaging } from './product-packaging.model.js';

/** Backfill `isStandard` on existing packaging rows. Idempotent. */
export async function migrateProductPackagingIsStandard(): Promise<void> {
  await ProductPackaging.updateMany(
    { isStandard: { $exists: false } },
    { $set: { isStandard: false } }
  );
}