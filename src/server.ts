import { createApp } from './app.js';
import { migrateBusinessCategorySchema } from './modules/business-categories/business-category.migrate.js';
import { migrateProductGstFields } from './modules/products/product.migrate.js';
import { migrateProductPackagingIsStandard } from './modules/product-packaging/product-packaging.migrate.js';
import { seedStateMasterIfEmpty } from './modules/states/state.seed.js';
import { ensureDefaultBusinessProfile } from './modules/business-profile/business-profile.service.js';
import { migrateQuotationCounter } from './modules/quotations/quotation.migrate.js';
import { connectDatabase } from './shared/database/connection.js';
import { env } from './config/env.js';

async function main(): Promise<void> {
  await connectDatabase();
  await migrateBusinessCategorySchema();
  await migrateProductGstFields();
  await migrateProductPackagingIsStandard();
  await seedStateMasterIfEmpty();
  await ensureDefaultBusinessProfile();
  await migrateQuotationCounter();
  const app = createApp();
  app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.info(`Server listening on port ${env.PORT}`);
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start server', err);
  process.exit(1);
});