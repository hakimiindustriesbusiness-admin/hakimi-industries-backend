import { Types } from 'mongoose';
import {
  PRODUCT_DEFAULT_GST_VALUE,
  PRODUCT_DEFAULT_HSN_CODE,
} from './product.constants.js';
import { Product } from './product.model.js';

/** Product id from catalog (set full HSN + 18% GST when present). */
const SAMPLE_PRODUCT_ID = '6b2eb5a599ffe32d7a470798';

/** Backfill GST fields on existing products. Idempotent. */
export async function migrateProductGstFields(): Promise<void> {
  await Product.updateMany(
    { gstApplicable: { $exists: false } },
    { $set: { gstApplicable: true } }
  );
  await Product.updateMany(
    { gstType: { $exists: false } },
    { $set: { gstType: 'percentage' } }
  );
  await Product.updateMany(
    { gstValue: { $exists: false } },
    { $set: { gstValue: 0 } }
  );
  await Product.updateMany(
    { hsnCode: { $exists: false } },
    { $set: { hsnCode: null } }
  );

  const taxProfile = {
    hsnCode: PRODUCT_DEFAULT_HSN_CODE,
    gstApplicable: true,
    gstType: 'percentage' as const,
    gstValue: PRODUCT_DEFAULT_GST_VALUE,
  };

  if (Types.ObjectId.isValid(SAMPLE_PRODUCT_ID)) {
    const byId = await Product.findById(SAMPLE_PRODUCT_ID).setOptions({ includeDeleted: true });
    if (byId) {
      byId.hsnCode = taxProfile.hsnCode;
      byId.gstApplicable = taxProfile.gstApplicable;
      byId.gstType = taxProfile.gstType;
      byId.gstValue = taxProfile.gstValue;
      await byId.save();
      return;
    }
  }

  const first = await Product.findOne().sort({ createdAt: 1 }).setOptions({ includeDeleted: true });
  if (!first) return;

  first.hsnCode = taxProfile.hsnCode;
  first.gstApplicable = taxProfile.gstApplicable;
  first.gstType = taxProfile.gstType;
  first.gstValue = taxProfile.gstValue;
  await first.save();
}