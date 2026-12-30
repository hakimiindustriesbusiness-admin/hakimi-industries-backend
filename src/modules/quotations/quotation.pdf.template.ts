import fs from 'fs';
import ejs from 'ejs';
import { templatePath } from '../../shared/templates/templates.paths.js';
import type { AdminQuotation } from './quotation.types.js';
import { formatQuotationExpirationDate } from './quotation.utils.js';

const QUOTATION_DOCUMENT = ['quotations', 'quotation.document.ejs'] as const;
const QUOTATION_STYLES = ['quotations', 'quotation.pdf.css'] as const;
const QUOTATION_LOGO = ['quotations', 'assets', 'hakimi-industries-logo.jpg'] as const;

export type QuotationMoneyVariant = 'default' | 'credit' | 'debit';

export interface QuotationMoneyView {
  display: string;
  variant: QuotationMoneyVariant;
}

function loadQuotationLogoDataUri(): string | null {
  try {
    const logoPath = templatePath(...QUOTATION_LOGO);
    if (!fs.existsSync(logoPath)) return null;
    const buffer = fs.readFileSync(logoPath);
    return `data:image/jpeg;base64,${buffer.toString('base64')}`;
  } catch {
    return null;
  }
}

function currencySymbol(currency: string): string {
  return currency === 'INR' ? '₹' : `${currency} `;
}

/** Neutral amount (no sign prefix). */
function moneyNeutral(amount: number, currency: string): QuotationMoneyView {
  const sym = currencySymbol(currency);
  return {
    display: `${sym}${amount.toFixed(2)}`,
    variant: 'default',
  };
}

/** Always shown as a deduction (red, minus). */
function moneyDebit(amount: number, currency: string): QuotationMoneyView {
  const sym = currencySymbol(currency);
  if (amount <= 0) {
    return { display: `${sym}0.00`, variant: 'default' };
  }
  return {
    display: `−${sym}${amount.toFixed(2)}`,
    variant: 'debit',
  };
}

/** Signed adjustment: + green / − red. */
function moneySigned(amount: number, currency: string): QuotationMoneyView | null {
  if (amount === 0) return null;
  const sym = currencySymbol(currency);
  if (amount > 0) {
    return { display: `+${sym}${amount.toFixed(2)}`, variant: 'credit' };
  }
  return {
    display: `−${sym}${Math.abs(amount).toFixed(2)}`,
    variant: 'debit',
  };
}

/** Tax / fee lines shown as additions (green +). */
function moneyCredit(amount: number, currency: string): QuotationMoneyView {
  const sym = currencySymbol(currency);
  if (amount <= 0) {
    return { display: `${sym}0.00`, variant: 'default' };
  }
  return {
    display: `+${sym}${amount.toFixed(2)}`,
    variant: 'credit',
  };
}

function lineDescription(
  productName: string,
  variantName: string | null | undefined,
  packagingName: string | null | undefined
): string {
  let text = productName;
  if (variantName) text += ` / ${variantName}`;
  if (packagingName) text += ` (${packagingName})`;
  return text;
}

export function buildQuotationPdfViewModel(
  quotation: AdminQuotation,
  businessLegalName: string
): Record<string, unknown> {
  const currency = quotation.currency || 'INR';
  const currencyLabel = currency === 'USD' ? '$ USD' : '₹ INR';
  const gstTotalView = moneyCredit(quotation.gstTotal, currency);

  return {
    businessLegalName,
    logoDataUri: loadQuotationLogoDataUri(),
    quotationNumber: quotation.quotationNumber,
    quotationDate: quotation.quotationDate.toISOString().slice(0, 10),
    currencyLabel,
    clientName: quotation.clientSnapshot.contactName,
    clientPhone: quotation.clientSnapshot.phoneNumber,
    clientEmail: quotation.clientSnapshot.email ?? null,
    clientGstin: quotation.clientSnapshot.gstin ?? null,
    placeOfSupplyState: quotation.placeOfSupplyState,
    placeOfSupplyStateCode: quotation.placeOfSupplyStateCode,
    supplyType:
      quotation.supplyType === 'inter_state' ? 'Inter-State' : 'Intra-State',
    items: quotation.items.map((line) => ({
      description: lineDescription(line.productName, line.variantName, line.packagingName),
      hsnCode: line.hsnCode ?? '—',
      quantity: `${line.quantity} ${line.unit}`,
      unitPrice: moneyNeutral(line.unitPrice, currency),
      discountAmount: moneyDebit(line.discountAmount, currency),
      taxableAmount: moneyNeutral(line.taxableAmount, currency),
      gstAmount: moneyCredit(line.gstAmount, currency),
      lineTotal: moneyNeutral(line.lineTotal, currency),
    })),
    subtotal: moneyNeutral(quotation.subtotal, currency),
    discountTotal: moneyDebit(quotation.discountTotal, currency),
    taxableAmount: moneyNeutral(quotation.taxableAmount, currency),
    cgst: moneyCredit(quotation.cgstTotal, currency),
    sgst: moneyCredit(quotation.sgstTotal, currency),
    igst: moneyCredit(quotation.igstTotal, currency),
    gstTotal: gstTotalView,
    roundingAdjustment: moneySigned(quotation.roundingAdjustment, currency),
    grandTotal: moneyNeutral(quotation.grandTotal, currency),
    customerNotes: quotation.customerNotes,
    showExpirationNotice:
      quotation.includeExpirationDateInPdf && quotation.expirationDate !== null,
    expirationDateFormatted:
      quotation.expirationDate !== null
        ? formatQuotationExpirationDate(quotation.expirationDate)
        : null,
    termsLines: quotation.termsAndConditions?.terms.map((t) => t.line) ?? [],
    privacyLines: quotation.privacyPolicy?.policies.map((p) => p.line) ?? [],
    hasLegalFooter:
      (quotation.termsAndConditions?.terms.length ?? 0) > 0 ||
      (quotation.privacyPolicy?.policies.length ?? 0) > 0,
  };
}

export async function renderQuotationPdfHtml(
  quotation: AdminQuotation,
  businessLegalName: string
): Promise<string> {
  const styles = fs.readFileSync(templatePath(...QUOTATION_STYLES), 'utf8');
  const view = buildQuotationPdfViewModel(quotation, businessLegalName);
  return ejs.renderFile(templatePath(...QUOTATION_DOCUMENT), {
    ...view,
    styles,
  });
}