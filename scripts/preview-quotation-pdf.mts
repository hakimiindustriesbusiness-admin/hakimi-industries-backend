/**
 * Write quotation PDF HTML for a real quotation (read-only; no PDF upload).
 *   npm run preview:quotation-pdf -- <quotationId>
 * Output: ./quotation-preview.html (gitignored)
 */
import fs from 'fs';
import path from 'path';
import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { getRegisteredBusinessState } from '../src/modules/business-profile/business-profile.service.js';
import { renderQuotationPdfHtml } from '../src/modules/quotations/quotation.pdf.template.js';
import { quotationService } from '../src/modules/quotations/quotation.service.js';

const quotationId = process.argv[2];

async function main() {
  if (!quotationId) {
    console.error('Usage: npm run preview:quotation-pdf -- <quotationId>');
    process.exit(1);
  }

  await connectDatabase();
  try {
    const quotation = await quotationService.getById(quotationId);
    const { legalName } = await getRegisteredBusinessState();
    const businessLegalName = legalName.trim() || 'Hakimi Industries';

    const html = await renderQuotationPdfHtml(quotation, businessLegalName);
    const outPath = path.join(process.cwd(), 'quotation-preview.html');
    fs.writeFileSync(outPath, html, 'utf8');
    console.log(`Wrote ${outPath}`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});