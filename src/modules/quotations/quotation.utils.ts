import { createHash } from 'node:crypto';
import { AppError } from '../../shared/errors/AppError.js';
import { QUOTATION_ERROR_CODES } from './quotation.constants.js';
import type { AdminQuotation } from './quotation.types.js';

/** Calendar date label for PDF (e.g. 30 December 2026). */
export function formatQuotationExpirationDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function assertExpirationDateFields(
  expirationDate: Date | null,
  includeExpirationDateInPdf: boolean
): void {
  if (includeExpirationDateInPdf && expirationDate === null) {
    throw new AppError(
      'expirationDate is required when includeExpirationDateInPdf is true.',
      400,
      QUOTATION_ERROR_CODES.INVALID_EXPIRATION
    );
  }
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function quotationContentHash(quotation: {
  items: AdminQuotation['items'];
  clientSnapshot: AdminQuotation['clientSnapshot'];
  placeOfSupplyStateCode: string;
  supplyType: string;
  termsAndConditions: import('../company-contents/company-content.types.js').OperationalTermsSnapshot | null;
  privacyPolicy: import('../company-contents/company-content.types.js').OperationalPrivacyPolicySnapshot | null;
  customerNotes: string | null;
  expirationDate: Date | null;
  includeExpirationDateInPdf: boolean;
  totals: {
    grandTotal: number;
  };
}): string {
  const payload = JSON.stringify({
    items: quotation.items.map((line) => ({
      itemType: line.itemType,
      productId: line.productId?.toString() ?? null,
      variantId: line.variantId?.toString() ?? null,
      packagingId: line.packagingId?.toString() ?? null,
      productName: line.productName,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountType: line.discountType,
      discountValue: line.discountValue,
      priceIncludesGst: line.priceIncludesGst,
      lineTotal: line.lineTotal,
    })),
    clientSnapshot: quotation.clientSnapshot,
    placeOfSupplyStateCode: quotation.placeOfSupplyStateCode,
    supplyType: quotation.supplyType,
    termsAndConditions: quotation.termsAndConditions,
    privacyPolicy: quotation.privacyPolicy,
    customerNotes: quotation.customerNotes,
    expirationDate: quotation.expirationDate?.toISOString() ?? null,
    includeExpirationDateInPdf: quotation.includeExpirationDateInPdf,
    grandTotal: quotation.totals.grandTotal,
  });
  return createHash('sha256').update(payload).digest('hex');
}

export function isQuotationPdfStale(quotation: AdminQuotation): boolean {
  if (quotation.pdf.status !== 'generated') return true;
  if (!quotation.pdf.contentHash) return true;
  const current = quotationContentHash({
    items: quotation.items,
    clientSnapshot: quotation.clientSnapshot,
    placeOfSupplyStateCode: quotation.placeOfSupplyStateCode,
    supplyType: quotation.supplyType,
    termsAndConditions: quotation.termsAndConditions,
    privacyPolicy: quotation.privacyPolicy,
    customerNotes: quotation.customerNotes,
    expirationDate: quotation.expirationDate,
    includeExpirationDateInPdf: quotation.includeExpirationDateInPdf,
    totals: { grandTotal: quotation.grandTotal },
  });
  return current !== quotation.pdf.contentHash;
}

export function buildQuotationPdfStorageKey(quotationNumber: string, version: number): string {
  const year = new Date().getUTCFullYear();
  return `quotations/${year}/${quotationNumber}/version-${version}.pdf`;
}