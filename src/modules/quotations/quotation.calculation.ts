import { AppError } from '../../shared/errors/AppError.js';
import { QUOTATION_ERROR_CODES, type QuotationSupplyType } from './quotation.constants.js';
import { roundMoney } from './quotation.utils.js';
import type { QuotationLineInput, QuotationLineItem, QuotationTotals } from './quotation.types.js';
import { Types } from 'mongoose';

export type CalculableLine = Omit<
  QuotationLineItem,
  '_id' | 'discountAmount' | 'taxableAmount' | 'gstAmount' | 'cgstRate' | 'cgstAmount' | 'sgstRate' | 'sgstAmount' | 'igstRate' | 'igstAmount' | 'lineTotal'
>;

function resolveDiscount(gross: number, type: QuotationLineInput['discountType'], value: number) {
  const discountValue = value ?? 0;
  if (!type || discountValue <= 0) {
    return { discountType: null, discountValue: 0, discountAmount: 0 };
  }
  let discountAmount = 0;
  if (type === 'percentage') {
    if (discountValue > 100) {
      throw new AppError('Percentage discount cannot exceed 100.', 400, QUOTATION_ERROR_CODES.INVALID_DISCOUNT);
    }
    discountAmount = roundMoney(gross * (discountValue / 100));
  } else {
    discountAmount = roundMoney(discountValue);
  }
  if (discountAmount > gross) {
    throw new AppError('Discount cannot exceed line gross amount.', 400, QUOTATION_ERROR_CODES.INVALID_DISCOUNT);
  }
  return { discountType: type, discountValue: discountValue, discountAmount };
}

export function calculateQuotationLine(
  base: CalculableLine,
  supplyType: QuotationSupplyType
): QuotationLineItem {
  if (base.quantity <= 0) {
    throw new AppError('Quantity must be greater than zero.', 400, QUOTATION_ERROR_CODES.INVALID_ITEM);
  }
  if (base.unitPrice < 0) {
    throw new AppError('Unit price cannot be negative.', 400, QUOTATION_ERROR_CODES.INVALID_ITEM);
  }

  const gross = roundMoney(base.quantity * base.unitPrice);
  const discount = resolveDiscount(gross, base.discountType, base.discountValue);

  let taxableAmount = 0;
  let gstAmount = 0;
  let lineTotal = 0;
  let cgstRate = 0;
  let cgstAmount = 0;
  let sgstRate = 0;
  let sgstAmount = 0;
  let igstRate = 0;
  let igstAmount = 0;

  if (!base.gstApplicable || !base.gstValue) {
    taxableAmount = roundMoney(gross - discount.discountAmount);
    lineTotal = taxableAmount;
  } else if (base.gstType !== 'percentage') {
    throw new AppError(
      'Fixed GST type is not supported for quotation tax calculation.',
      400,
      QUOTATION_ERROR_CODES.INVALID_GST
    );
  } else {
    const rate = base.gstValue;
    if (rate < 0 || rate > 100) {
      throw new AppError('GST rate must be between 0 and 100.', 400, QUOTATION_ERROR_CODES.INVALID_GST);
    }
    if (base.priceIncludesGst) {
      const discountedInclusive = roundMoney(gross - discount.discountAmount);
      taxableAmount = roundMoney(discountedInclusive / (1 + rate / 100));
      gstAmount = roundMoney(discountedInclusive - taxableAmount);
      lineTotal = discountedInclusive;
    } else {
      taxableAmount = roundMoney(gross - discount.discountAmount);
      gstAmount = roundMoney(taxableAmount * (rate / 100));
      lineTotal = roundMoney(taxableAmount + gstAmount);
    }

    if (supplyType === 'intra_state') {
      cgstRate = rate / 2;
      sgstRate = rate / 2;
      cgstAmount = roundMoney(gstAmount / 2);
      sgstAmount = roundMoney(gstAmount - cgstAmount);
    } else {
      igstRate = rate;
      igstAmount = gstAmount;
    }
  }

  return {
    _id: new Types.ObjectId(),
    ...base,
    discountType: discount.discountType,
    discountValue: discount.discountValue,
    discountAmount: discount.discountAmount,
    taxableAmount,
    gstAmount,
    cgstRate,
    cgstAmount,
    sgstRate,
    sgstAmount,
    igstRate,
    igstAmount,
    lineTotal,
  };
}

export function calculateQuotationTotals(lines: QuotationLineItem[]): QuotationTotals {
  const subtotal = roundMoney(lines.reduce((sum, line) => sum + roundMoney(line.quantity * line.unitPrice), 0));
  const discountTotal = roundMoney(lines.reduce((sum, line) => sum + line.discountAmount, 0));
  const taxableAmount = roundMoney(lines.reduce((sum, line) => sum + line.taxableAmount, 0));
  const cgstTotal = roundMoney(lines.reduce((sum, line) => sum + line.cgstAmount, 0));
  const sgstTotal = roundMoney(lines.reduce((sum, line) => sum + line.sgstAmount, 0));
  const igstTotal = roundMoney(lines.reduce((sum, line) => sum + line.igstAmount, 0));
  const gstTotal = roundMoney(cgstTotal + sgstTotal + igstTotal);
  const rawGrand = roundMoney(lines.reduce((sum, line) => sum + line.lineTotal, 0));
  const grandTotal = roundMoney(rawGrand);
  const roundingAdjustment = roundMoney(grandTotal - rawGrand);

  return {
    subtotal,
    discountTotal,
    taxableAmount,
    cgstTotal,
    sgstTotal,
    igstTotal,
    gstTotal,
    roundingAdjustment,
    grandTotal,
  };
}