import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { migrateBusinessCategorySchema } from '../src/modules/business-categories/business-category.migrate.js';

async function main() {
  await connectDatabase();
  await migrateBusinessCategorySchema();
  await disconnectDatabase();
  console.info('Business categories schema migration complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});