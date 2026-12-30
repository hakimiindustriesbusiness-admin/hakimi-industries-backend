import { allocateNextSequence } from '../../shared/sequences/counter.model.js';
import { QUOTATION_COUNTER_KEY, QUOTATION_NUMBER_PREFIX } from './quotation.constants.js';

export async function generateNextQuotationNumber(): Promise<string> {
  const seq = await allocateNextSequence(QUOTATION_COUNTER_KEY);
  return `${QUOTATION_NUMBER_PREFIX}-${String(seq).padStart(4, '0')}`;
}