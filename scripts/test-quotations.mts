import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { User } from '../src/modules/users/user.model.js';
import { calculateQuotationLine, calculateQuotationTotals } from '../src/modules/quotations/quotation.calculation.js';
import type { CalculableLine } from '../src/modules/quotations/quotation.calculation.js';
import { businessContactService } from '../src/modules/business-contacts/business-contact.service.js';
import { BusinessCategory } from '../src/modules/business-categories/business-category.model.js';
import { Product } from '../src/modules/products/product.model.js';
import { Category } from '../src/modules/categories/category.model.js';
import { quotationService } from '../src/modules/quotations/quotation.service.js';
import { ensureDefaultBusinessProfile } from '../src/modules/business-profile/business-profile.service.js';
import { seedStateMasterIfEmpty } from '../src/modules/states/state.seed.js';

const results: { name: string; ok: boolean; detail?: string }[] = [];
function record(name: string, ok: boolean, detail?: string) {
  results.push({ name, ok, detail });
}

function baseLine(overrides: Partial<CalculableLine>): CalculableLine {
  return {
    itemType: 'manual',
    categoryId: null,
    subcategoryId: null,
    productId: null,
    variantId: null,
    packagingId: null,
    categoryName: null,
    subcategoryName: null,
    productName: 'Test Item',
    variantName: null,
    packagingName: null,
    description: null,
    quantity: 1,
    unit: 'pcs',
    standardPrice: null,
    unitPrice: 100,
    discountType: null,
    discountValue: 0,
    hsnCode: null,
    gstApplicable: false,
    gstType: null,
    gstValue: 0,
    priceIncludesGst: false,
    ...overrides,
  };
}

async function main() {
  const exclusive = calculateQuotationLine(
    baseLine({
      quantity: 20,
      unitPrice: 350,
      discountType: 'percentage',
      discountValue: 5,
      gstApplicable: true,
      gstType: 'percentage',
      gstValue: 18,
      priceIncludesGst: false,
    }),
    'intra_state'
  );
  record('GST-exclusive line total', exclusive.lineTotal === 7847);
  record('GST-exclusive taxable', exclusive.taxableAmount === 6650);

  const inclusive = calculateQuotationLine(
    baseLine({
      quantity: 100,
      unitPrice: 500,
      discountType: 'fixed',
      discountValue: 500,
      gstApplicable: true,
      gstType: 'percentage',
      gstValue: 18,
      priceIncludesGst: true,
    }),
    'inter_state'
  );
  record('GST-inclusive line total', inclusive.lineTotal === 49500);
  record('IGST on inter-state', inclusive.igstAmount > 0 && inclusive.cgstAmount === 0);

  let rejected = false;
  try {
    calculateQuotationLine(baseLine({ quantity: 1, unitPrice: 100, discountType: 'fixed', discountValue: 200 }), 'intra_state');
  } catch {
    rejected = true;
  }
  record('Reject discount > gross', rejected);

  const totals = calculateQuotationTotals([exclusive, inclusive]);
  record('Quotation totals grandTotal', totals.grandTotal > 0);

  await connectDatabase();
  await seedStateMasterIfEmpty();
  await ensureDefaultBusinessProfile();

  const user = await User.findOne({ isActive: true });
  if (!user) throw new Error('No active user');
  const audit = { userId: user._id };

  const clientCategory = await BusinessCategory.findOne({ nameNormalized: 'client', isDeleted: false });
  let clientId: string | undefined;
  if (clientCategory) {
    const client = await businessContactService.create(
      {
        contactName: 'Quotation Test Client',
        phoneNumber: '+91 9111111111',
        businessCategoryId: String(clientCategory._id),
        status: 'active',
      },
      audit
    );
    clientId = String(client._id);
    await businessContactService.update(
      clientId,
      {
        contactName: client.contactName,
        phoneNumber: client.phoneNumber,
        businessCategoryId: String(clientCategory._id),
      },
      audit
    );
  }

  const product = await Product.findOne({ isDeleted: false, status: 'active' });
  const main = product
    ? await Category.findById(product.categoryId)
    : await Category.findOne({ parentId: null, isDeleted: false });
  const sub = product
    ? await Category.findById(product.subcategoryId)
    : main && (await Category.findOne({ parentId: main._id, isDeleted: false }));

  if (clientId && product && main && sub) {
    const created = await quotationService.create(
      {
        clientId,
        enquiryId: null,
        placeOfSupplyStateCode: '24',
        placeOfSupplyState: 'Gujarat',
        items: [
          {
            itemType: 'catalog',
            categoryId: String(main._id),
            subcategoryId: String(sub._id),
            productId: String(product._id),
            quantity: 2,
            unitPrice: 150,
            discountType: 'percentage',
            discountValue: 10,
            priceIncludesGst: false,
          },
          {
            itemType: 'manual',
            productName: 'Custom bolt',
            quantity: 5,
            unit: 'pcs',
            unitPrice: 20,
            gstApplicable: false,
          },
        ],
      },
      audit
    );
    record('Create quotation', created.quotationNumber.startsWith('HK-QUO-'));
    record('Backend totals', created.grandTotal > 0);

    try {
      await quotationService.generatePdf(String(created._id), audit);
      record('Generate PDF', true);
    } catch (err) {
      record('Generate PDF', false, err instanceof Error ? err.message : 'failed');
    }
  } else {
    record('Integration create (data available)', false, 'missing client/product/category');
  }

  console.table(results);
  const failed = results.filter((r) => !r.ok);
  await disconnectDatabase();
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});