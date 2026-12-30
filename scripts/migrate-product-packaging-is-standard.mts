import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { migrateProductPackagingIsStandard } from '../src/modules/product-packaging/product-packaging.migrate.js';
import { ProductPackaging } from '../src/modules/product-packaging/product-packaging.model.js';

async function main() {
  await connectDatabase();
  await migrateProductPackagingIsStandard();
  const missing = await ProductPackaging.countDocuments({
    isStandard: { $exists: false },
  }).setOptions({ includeDeleted: true });
  // eslint-disable-next-line no-console
  console.info('Packaging rows still missing isStandard:', missing);
  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});