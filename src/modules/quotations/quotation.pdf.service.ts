import puppeteer from 'puppeteer';
import { objectStorage } from '../storage/object-storage.service.js';
import { AppError } from '../../shared/errors/AppError.js';
import {
  QUOTATION_ERROR_CODES,
  QUOTATION_SIGNED_URL_TTL_SECONDS,
} from './quotation.constants.js';
import { buildQuotationPdfStorageKey } from './quotation.utils.js';
import { renderQuotationPdfHtml } from './quotation.pdf.template.js';
import type { AdminQuotation } from './quotation.types.js';

export async function generateQuotationPdfBuffer(
  quotation: AdminQuotation,
  businessLegalName: string
): Promise<Buffer> {
  const html = await renderQuotationPdfHtml(quotation, businessLegalName);
  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '9mm', right: '11mm', bottom: '11mm', left: '11mm' },
    });
    return Buffer.from(pdf);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'PDF rendering failed.';
    throw new AppError(message, 500, QUOTATION_ERROR_CODES.PDF_GENERATION_FAILED);
  } finally {
    await browser?.close();
  }
}

export async function uploadQuotationPdf(
  quotationNumber: string,
  version: number,
  buffer: Buffer
): Promise<{ storageKey: string; fileName: string }> {
  const storageKey = buildQuotationPdfStorageKey(quotationNumber, version);
  const fileName = `${quotationNumber}-v${version}.pdf`;
  try {
    objectStorage.assertConfigured();
    await objectStorage.putObject({
      key: storageKey,
      body: buffer,
      contentType: 'application/pdf',
    });
    return { storageKey, fileName };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Failed to upload quotation PDF.', 500, QUOTATION_ERROR_CODES.PDF_UPLOAD_FAILED);
  }
}

export async function createSignedPdfUrl(storageKey: string): Promise<string> {
  try {
    objectStorage.assertConfigured();
    return await objectStorage.getSignedDownloadUrl(storageKey, QUOTATION_SIGNED_URL_TTL_SECONDS);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Failed to sign PDF URL.', 500, QUOTATION_ERROR_CODES.PDF_GENERATION_FAILED);
  }
}