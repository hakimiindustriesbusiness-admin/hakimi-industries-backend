import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { User } from '../src/modules/users/user.model.js';
import { BUSINESS_CATEGORY_SEED_RECORDS } from '../src/modules/business-categories/business-category.seed-data.js';
import { generateNextBusinessCategoryCode } from '../src/modules/business-categories/business-category.code.js';
import { normalizeBusinessCategoryName } from '../src/modules/business-categories/business-category.helpers.js';
import { migrateBusinessCategorySchema } from '../src/modules/business-categories/business-category.migrate.js';
import { BusinessCategory } from '../src/modules/business-categories/business-category.model.js';

async function resolveSeedUserId() {
  const user = await User.findOne({ isActive: true }).sort({ createdAt: 1 });
  if (!user) {
    throw new Error('No active user found. Run bootstrap or create an admin user before seeding.');
  }
  return user._id;
}

async function main(): Promise<void> {
  await connectDatabase();
  await migrateBusinessCategorySchema();
  const createdBy = await resolveSeedUserId();

  let inserted = 0;
  let skipped = 0;

  for (const seed of BUSINESS_CATEGORY_SEED_RECORDS) {
    const nameNormalized = normalizeBusinessCategoryName(seed.name);
    const existing = await BusinessCategory.findOne({
      $or: [{ nameNormalized }, { categoryNameNormalized: nameNormalized }],
    }).setOptions({
      includeDeleted: true,
    });

    if (existing) {
      skipped += 1;
      continue;
    }

    await BusinessCategory.create({
      categoryCode: await generateNextBusinessCategoryCode(),
      name: seed.name,
      nameNormalized,
      description: seed.description,
      sortOrder: seed.sortOrder,
      status: 'active',
      createdBy,
      updatedBy: createdBy,
    });
    inserted += 1;
  }

  // eslint-disable-next-line no-console
  console.info(
    `Business categories seed complete. inserted=${inserted}, skipped(existing)=${skipped}`
  );

  await disconnectDatabase();
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});