import { BusinessCategory } from './business-category.model.js';
import { normalizeBusinessCategoryName } from './business-category.helpers.js';

const LEGACY_NAME_INDEX = 'categoryNameNormalized_1';

/** One-time safe migration after `categoryName` → `name` rename. Idempotent. */
export async function migrateBusinessCategorySchema(): Promise<void> {
  const collection = BusinessCategory.collection;
  const indexes = await collection.indexes();

  for (const idx of indexes) {
    if (idx.name === LEGACY_NAME_INDEX) {
      await collection.dropIndex(LEGACY_NAME_INDEX);
    }
  }

  const legacy = await BusinessCategory.find()
    .setOptions({ includeDeleted: true })
    .lean();

  for (const row of legacy) {
    const doc = row as {
      _id: typeof row._id;
      name?: string;
      nameNormalized?: string;
      categoryName?: string;
      categoryNameNormalized?: string;
    };

    const legacyName = doc.categoryName?.trim();
    const currentName = doc.name?.trim();
    const resolvedName = currentName || legacyName;
    if (!resolvedName) continue;

    const nameNormalized =
      doc.nameNormalized?.trim() ||
      doc.categoryNameNormalized?.trim() ||
      normalizeBusinessCategoryName(resolvedName);

    const needsUpdate =
      doc.name !== resolvedName ||
      doc.nameNormalized !== nameNormalized ||
      doc.categoryName !== undefined ||
      doc.categoryNameNormalized !== undefined;

    if (!needsUpdate) continue;

    await collection.updateOne(
      { _id: doc._id },
      {
        $set: { name: resolvedName, nameNormalized },
        $unset: { categoryName: '', categoryNameNormalized: '' },
      }
    );
  }

  await BusinessCategory.syncIndexes();
}