import { connectDatabase, disconnectDatabase } from '../src/shared/database/connection.js';
import { User } from '../src/modules/users/user.model.js';
import { BusinessCategory } from '../src/modules/business-categories/business-category.model.js';
import { businessContactService } from '../src/modules/business-contacts/business-contact.service.js';
import {
  createBusinessContactSchema,
  updateBusinessContactSchema,
} from '../src/modules/business-contacts/business-contact.validation.js';

const results: { name: string; ok: boolean; detail?: string }[] = [];

function record(name: string, ok: boolean, detail?: string) {
  results.push({ name, ok, detail });
}

async function main() {
  await connectDatabase();
  const user = await User.findOne({ isActive: true });
  if (!user) {
    throw new Error('No active user — cannot run integration tests.');
  }
  const audit = { userId: user._id };

  const clientCategory = await BusinessCategory.findOne({
    $or: [{ nameNormalized: 'client' }, { categoryNameNormalized: 'client' }],
    status: 'active',
    isDeleted: false,
  });

  record('Client category exists (active)', Boolean(clientCategory));

  const inactiveCategory = await BusinessCategory.findOne({
    status: 'inactive',
    isDeleted: false,
  });

  record('Reject missing contact name', !createBusinessContactSchema.safeParse({
    phoneNumber: '9876543210',
    businessCategoryId: '507f1f77bcf86cd799439011',
  }).success);

  record('Reject missing phone', !createBusinessContactSchema.safeParse({
    contactName: 'Test',
    businessCategoryId: '507f1f77bcf86cd799439011',
  }).success);

  record('Reject invalid email', !createBusinessContactSchema.safeParse({
    contactName: 'Test',
    phoneNumber: '9876543210',
    businessCategoryId: '507f1f77bcf86cd799439011',
    email: 'not-an-email',
  }).success);

  if (!clientCategory) {
    console.table(results);
    await disconnectDatabase();
    process.exit(1);
  }

  const created = await businessContactService.create(
    {
      contactName: 'Integration Test Contact',
      phoneNumber: '+1 555-0100',
      businessCategoryId: String(clientCategory._id),
      email: 'integration@test.example',
      status: 'active',
    },
    audit
  );
  record('Create contact', created.contactCode.startsWith('HK-BC-'));
  record('Populated category on create', created.businessCategory.name.length > 0);

  const duplicatePhone = await businessContactService.create(
    {
      contactName: 'Another Contact Same Phone',
      phoneNumber: '+1 555-0100',
      businessCategoryId: String(clientCategory._id),
      status: 'active',
    },
    audit
  );
  record('Duplicate phone allowed', duplicatePhone.phoneNumber === '+1 555-0100');

  if (inactiveCategory) {
    let rejected = false;
    try {
      await businessContactService.create(
        {
          contactName: 'Bad Cat',
          phoneNumber: '1111111111',
          businessCategoryId: String(inactiveCategory._id),
          status: 'active',
        },
        audit
      );
    } catch {
      rejected = true;
    }
    record('Reject inactive category on create', rejected);
  }

  const listed = await businessContactService.list({
    search: 'Integration',
    businessCategoryId: String(clientCategory._id),
    status: 'active',
  });
  record('Search and filter list', listed.items.some((i) => i._id.equals(created._id)));

  const updated = await businessContactService.update(
    String(created._id),
    { contactName: 'Integration Test Contact Updated' },
    audit
  );
  record('Update contact', updated.contactName.includes('Updated'));

  await businessContactService.setStatus(String(created._id), 'inactive', audit);
  const activeList = await businessContactService.listActive({
    businessCategoryId: String(clientCategory._id),
  });
  record('Inactive excluded from /active', !activeList.some((i) => i._id.equals(created._id)));

  await businessContactService.softDelete(String(created._id), audit);
  const afterDelete = await businessContactService.list({ search: created.contactCode });
  record('Soft-deleted excluded from list', !afterDelete.items.some((i) => i._id.equals(created._id)));

  record('Update schema rejects contactCode', !updateBusinessContactSchema.safeParse({
    contactCode: 'HK-BC-9999',
  }).success);

  let invalidCategoryRejected = false;
  try {
    await businessContactService.create(
      {
        contactName: 'Bad Category',
        phoneNumber: '2222222222',
        businessCategoryId: '507f1f77bcf86cd799439099',
        status: 'active',
      },
      audit
    );
  } catch {
    invalidCategoryRejected = true;
  }
  record('Reject invalid businessCategoryId', invalidCategoryRejected);

  console.table(results);
  const failed = results.filter((r) => !r.ok);
  await disconnectDatabase();
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});