import { Counter } from '../../shared/sequences/counter.model.js';
import { QUOTATION_COUNTER_KEY, QUOTATION_NUMBER_PREFIX } from './quotation.constants.js';
import { Quotation } from './quotation.model.js';

/** Align atomic counter with highest existing quotation number. Idempotent. */
export async function migrateQuotationCounter(): Promise<void> {
  const rows = await Quotation.find({
    quotationNumber: { $regex: `^${QUOTATION_NUMBER_PREFIX}-\\d+$` },
  })
    .select('quotationNumber')
    .setOptions({ includeDeleted: true })
    .lean();

  let max = 0;
  for (const row of rows) {
    const suffix = row.quotationNumber.slice(QUOTATION_NUMBER_PREFIX.length + 1);
    const n = Number.parseInt(suffix, 10);
    if (!Number.isNaN(n)) max = Math.max(max, n);
  }

  const existing = await Counter.findById(QUOTATION_COUNTER_KEY);
  if (!existing || existing.sequence < max) {
    await Counter.findByIdAndUpdate(
      QUOTATION_COUNTER_KEY,
      { $set: { sequence: max, updatedAt: new Date() } },
      { upsert: true }
    );
  }
}