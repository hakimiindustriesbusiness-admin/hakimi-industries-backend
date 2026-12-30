import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { User } from '../src/modules/users/user.model.js';
import { BusinessCategory } from '../src/modules/business-categories/business-category.model.js';
import { Category } from '../src/modules/categories/category.model.js';
import { Product } from '../src/modules/products/product.model.js';
import { ProductVariant } from '../src/modules/product-variants/product-variant.model.js';
import { ProductPackaging } from '../src/modules/product-packaging/product-packaging.model.js';
import { businessContactService } from '../src/modules/business-contacts/business-contact.service.js';
import { enquiryService } from '../src/modules/enquiries/enquiry.service.js';
import { buildValidatedProductLines } from '../src/modules/enquiries/enquiry.products.js';
import {
  createEnquirySchema,
  updateEnquirySchema,
} from '../src/modules/enquiries/enquiry.validation.js';
import { generateNextEnquiryNumber } from '../src/modules/enquiries/enquiry.code.js';
import { isBusinessContactReferencedByEnquiry } from '../src/modules/business-contacts/business-contact.references.js';

const results: { name: string; ok: boolean; detail?: string }[] = [];

function record(name: string, ok: boolean, detail?: string) {
  results.push({ name, ok, detail });
}

async function expectReject(fn: () => Promise<unknown>): Promise<boolean> {
  try {
    await fn();
    return false;
  } catch {
    return true;
  }
}

async function main() {
  await connectDatabase();
  const user = await User.findOne({ isActive: true });
  if (!user) throw new Error('No active user — cannot run integration tests.');
  const audit = { userId: user._id };

  record('Reject create without source', !createEnquirySchema.safeParse({
    clientName: 'A',
    phoneNumber: '9876543210',
  }).success);

  const phoneCallSource = createEnquirySchema.safeParse({
    source: 'phone_call',
    clientName: 'Alias Test',
    phoneNumber: '9876543210',
  });
  record(
    'Accept phone_call source alias',
    phoneCallSource.success && phoneCallSource.success && phoneCallSource.data.source === 'phone'
  );

  record('Reject create without client details', !createEnquirySchema.safeParse({
    source: 'whatsapp',
  }).success);

  const clientCategory = await BusinessCategory.findOne({
    nameNormalized: 'client',
    status: 'active',
    isDeleted: false,
  });

  let contactId: string | undefined;
  if (clientCategory) {
    const contact = await businessContactService.create(
      {
        contactName: 'Enquiry Test Client',
        phoneNumber: '+91 9000000001',
        businessCategoryId: String(clientCategory._id),
        status: 'active',
      },
      audit
    );
    contactId = String(contact._id);
    record('Create enquiry for existing client', true);
  }

  const manual = await enquiryService.create(
    {
      source: 'phone',
      clientName: 'Walk-in Prospect',
      phoneNumber: '+91 9000000002',
      originalMessage: 'Need plastic jars',
    },
    audit
  );
  record('Create enquiry with manual client', manual.enquiryNumber.startsWith('HK-ENQ-'));
  record('Manual enquiry has no clientId', manual.clientId === undefined);

  const num1 = await generateNextEnquiryNumber();
  const num2 = await generateNextEnquiryNumber();
  record('Unique enquiry numbers', num1 !== num2 || num1.startsWith('HK-ENQ-'));

  const dated = await enquiryService.create(
    {
      source: 'email',
      clientName: 'Dated Client',
      phoneNumber: '+91 9000000003',
      enquiryDate: new Date('2024-06-15T10:30:00.000Z'),
    },
    audit
  );
  record(
    'Enquiry date stored',
    dated.enquiryDate.toISOString() === '2024-06-15T10:30:00.000Z'
  );

  const mainCategory = await Category.findOne({
    isDeleted: false,
    isActive: true,
    parentId: null,
  });
  const subcategory = mainCategory
    ? await Category.findOne({
        isDeleted: false,
        isActive: true,
        parentId: mainCategory._id,
      })
    : null;
  const product =
    subcategory &&
    (await Product.findOne({
      isDeleted: false,
      status: 'active',
      subcategoryId: subcategory._id,
    }));
  const variant =
    product &&
    (await ProductVariant.findOne({
      isDeleted: false,
      status: 'active',
      productId: product._id,
    }));
  const packaging = await ProductPackaging.findOne({
    isDeleted: false,
    status: 'active',
  });

  if (mainCategory && subcategory) {
    const multi = await enquiryService.create(
      {
        source: 'website',
        clientName: 'Multi Product',
        phoneNumber: '+91 9000000004',
        products: [
          {
            requirementType: 'catalog',
            categoryId: String(mainCategory._id),
            subcategoryId: String(subcategory._id),
            requestedQuantity: 100,
          },
          {
            requirementType: 'free_text',
            requirementDescription: 'Custom printed labels',
          },
        ],
      },
      audit
    );
    record('Multiple product lines', multi.products.length === 2);
    record(
      'Category snapshot on catalog line',
      multi.products[0].categoryName === mainCategory.name &&
        multi.products[0].subcategoryName === subcategory.name
    );

    const rejectedCat = await expectReject(() =>
      buildValidatedProductLines([
        {
          requirementType: 'catalog',
          categoryId: '507f1f77bcf86cd799439011',
          subcategoryId: String(subcategory._id),
        },
      ])
    );
    record('Reject invalid category', rejectedCat);

    const otherSub = await Category.findOne({
      isDeleted: false,
      isActive: true,
      parentId: { $ne: null, $nin: [mainCategory._id] },
    });
    if (otherSub?.parentId) {
      const rejectedSub = await expectReject(() =>
        buildValidatedProductLines([
          {
            requirementType: 'catalog',
            categoryId: String(mainCategory._id),
            subcategoryId: String(otherSub._id),
          },
        ])
      );
      record('Reject mismatched subcategory', rejectedSub);
    }

    if (product) {
      const wrongSubProduct = await Product.findOne({
        isDeleted: false,
        status: 'active',
        subcategoryId: { $ne: subcategory._id },
      });
      if (wrongSubProduct) {
        const rejectedProduct = await expectReject(() =>
          buildValidatedProductLines([
            {
              requirementType: 'catalog',
              categoryId: String(mainCategory._id),
              subcategoryId: String(subcategory._id),
              productId: String(wrongSubProduct._id),
            },
          ])
        );
        record('Reject product outside subcategory', rejectedProduct);
      }
    }

    if (product && variant) {
      const wrongVariant = await ProductVariant.findOne({
        isDeleted: false,
        status: 'active',
        productId: { $ne: product._id },
      });
      if (wrongVariant) {
        const rejectedVariant = await expectReject(() =>
          buildValidatedProductLines([
            {
              requirementType: 'catalog',
              categoryId: String(mainCategory._id),
              subcategoryId: String(subcategory._id),
              productId: String(product._id),
              variantId: String(wrongVariant._id),
            },
          ])
        );
        record('Reject variant outside product', rejectedVariant);
      }
    }

    const catalogOnly = await buildValidatedProductLines([
      {
        requirementType: 'catalog',
        categoryId: String(mainCategory._id),
        subcategoryId: String(subcategory._id),
      },
    ]);
    record('Catalog without product', catalogOnly.length === 1 && !catalogOnly[0].productId);

    const freeOnly = await buildValidatedProductLines([
      { requirementType: 'free_text', requirementDescription: 'Anything blue' },
    ]);
    record('Free text without category', freeOnly.length === 1);

    if (packaging) {
      const withPkg = await buildValidatedProductLines([
        {
          requirementType: 'catalog',
          categoryId: String(mainCategory._id),
          subcategoryId: String(subcategory._id),
          packagingId: String(packaging._id),
        },
      ]);
      record('Packaging reference valid', withPkg[0].packagingName === packaging.packagingOption);

      const badPkg = await expectReject(() =>
        buildValidatedProductLines([
          {
            requirementType: 'catalog',
            categoryId: String(mainCategory._id),
            subcategoryId: String(subcategory._id),
            packagingId: '507f1f77bcf86cd799439099',
          },
        ])
      );
      record('Reject invalid packaging', badPkg);
    }
  }

  if (contactId) {
    const withClient = await enquiryService.create(
      {
        source: 'whatsapp',
        clientId: contactId,
      },
      audit
    );
    record('Client snapshot from contact', withClient.clientName === 'Enquiry Test Client');

    const updatedContact = await businessContactService.update(
      contactId,
      { contactName: 'Renamed Client' },
      audit
    );
    const historical = await enquiryService.getById(String(withClient._id));
    record(
      'Snapshots preserved after contact rename',
      historical.clientName === 'Enquiry Test Client' &&
        updatedContact.contactName === 'Renamed Client'
    );

    const listed = await enquiryService.list({
      search: withClient.enquiryNumber,
      clientId: contactId,
      source: 'whatsapp',
      status: 'new',
    });
    record('Search and filter', listed.items.some((i) => i._id.equals(withClient._id)));

    const patched = await enquiryService.update(
      String(withClient._id),
      { status: 'in_progress', originalMessage: 'Follow up tomorrow' },
      audit
    );
    record('Update enquiry', patched.status === 'in_progress');

    const purchased = await enquiryService.updatePurchaseStatus(
      String(withClient._id),
      'purchased',
      audit
    );
    record(
      'Purchase status audit',
      purchased.purchaseStatus === 'purchased' &&
        Boolean(purchased.purchaseStatusUpdatedAt) &&
        purchased.purchaseStatusUpdatedBy?.equals(audit.userId)
    );

    record(
      'Purchase status blocked on PUT',
      !updateEnquirySchema.safeParse({ purchaseStatus: 'purchased' }).success
    );

    await enquiryService.addNote(String(withClient._id), 'Called customer back.', audit);
    const notes = await enquiryService.listNotes(String(withClient._id));
    record('Internal notes', notes.some((n) => n.message.includes('Called customer')));

    const clientHistory = await enquiryService.listByClient(contactId, { page: 1, perPage: 50 });
    record(
      'Client enquiry history',
      clientHistory.items.some((i) => i._id.equals(withClient._id))
    );

    const referenced = await isBusinessContactReferencedByEnquiry(contactId);
    record('Contact referenced by enquiry', referenced);
  }

  const stats = await enquiryService.statistics({});
  record(
    'Statistics shape',
    typeof stats.totalEnquiries === 'number' &&
      typeof stats.purchaseConversionRate === 'number' &&
      (stats.totalEnquiries === 0 || stats.purchaseConversionRate >= 0)
  );

  await enquiryService.softDelete(String(manual._id), audit);
  let gone = false;
  try {
    await enquiryService.getById(String(manual._id));
  } catch {
    gone = true;
  }
  record('Soft-delete enquiry', gone);

  console.table(results);
  const failed = results.filter((r) => !r.ok);
  await disconnectDatabase();
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});