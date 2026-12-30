import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { migrateProductGstFields } from '../src/modules/products/product.migrate.js';
import { Product } from '../src/modules/products/product.model.js';

async function main() {
  await connectDatabase();
  await migrateProductGstFields();
  const sample = await Product.findOne({
    hsnCode: '73181500',
    gstValue: 18,
    gstType: 'percentage',
  })
    .select('name productCode hsnCode gstApplicable gstType gstValue')
    .lean();
  // eslint-disable-next-line no-console
  console.info('Sample product with tax profile:', sample ?? 'none');
  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});