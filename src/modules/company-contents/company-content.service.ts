import mongoose, { type Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { buildPaginationMeta, parsePagination } from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import {
  COMPANY_CONTENT_ERROR_CODES,
  type CompanyContentListSortField,
  type CompanyContentStatus,
  type CompanyContentType,
} from './company-content.constants.js';
import {
  assertContentStructure,
  normalizeCompanyContentTitle,
  normalizePolicyEntries,
  normalizeTermEntries,
} from './company-content.helpers.js';
import {
  toAdminCompanyContent,
  toPublicPrivacyPolicy,
  toTermsTemplateOption,
} from './company-content.mapper.js';
import { CompanyContent, type CompanyContentDocument } from './company-content.model.js';
import type { AdminCompanyContent, PublicPrivacyPolicy, TermsTemplateOption } from './company-content.types.js';
import type { CreateCompanyContentInput, UpdateCompanyContentInput } from './company-content.validation.js';

async function findById(contentId: string): Promise<CompanyContentDocument> {
  const id = assertValidObjectId(contentId, 'contentId');
  const doc = await CompanyContent.findById(id);
  if (!doc) {
    throw new AppError('Company content not found.', 404, COMPANY_CONTENT_ERROR_CODES.NOT_FOUND);
  }
  return doc;
}

async function assertTitleAvailable(
  titleNormalized: string,
  contentType: CompanyContentType,
  excludeId?: Types.ObjectId
): Promise<void> {
  const filter: Record<string, unknown> = {
    titleNormalized,
    contentType,
    isDeleted: false,
  };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await CompanyContent.findOne(filter);
  if (existing) {
    throw new AppError(
      'A document with this title already exists for the content type.',
      409,
      COMPANY_CONTENT_ERROR_CODES.DUPLICATE_TITLE
    );
  }
}

async function clearConflictingDefaults(
  doc: CompanyContentDocument,
  auditUserId: Types.ObjectId,
  session: mongoose.ClientSession
): Promise<void> {
  if (!doc.isDefault) {
    return;
  }
  await CompanyContent.updateMany(
    {
      _id: { $ne: doc._id },
      contentType: doc.contentType,
      isDeleted: false,
      status: 'active',
      isDefault: true,
    },
    { $set: { isDefault: false, updatedBy: auditUserId } },
    { session }
  );
}

function buildListSort(
  sortBy: CompanyContentListSortField,
  direction: 'asc' | 'desc'
): Record<string, 1 | -1> {
  const primary = direction === 'desc' ? -1 : 1;
  return { [sortBy]: primary, title: 1, _id: 1 };
}

export const companyContentService = {
  async create(
    input: CreateCompanyContentInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminCompanyContent> {
    const title = input.title.trim();
    const titleNormalized = normalizeCompanyContentTitle(title);
    await assertTitleAvailable(titleNormalized, input.contentType);

    const policies = normalizePolicyEntries(input.policies ?? []);
    const terms = normalizeTermEntries(input.terms ?? []);
    assertContentStructure({
      contentType: input.contentType,
      moduleType: [],
      isDefault: input.isDefault ?? false,
      policies,
      terms,
    });

    const doc = new CompanyContent({
      contentType: input.contentType,
      title,
      titleNormalized,
      description: input.description,
      moduleType: [],
      isDefault: input.isDefault,
      policies,
      terms,
      status: input.status,
      sortOrder: input.sortOrder,
      createdBy: audit.userId,
      updatedBy: audit.userId,
    });

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await clearConflictingDefaults(doc, audit.userId, session);
        await doc.save({ session });
      });
    } finally {
      await session.endSession();
    }

    return toAdminCompanyContent(doc);
  },

  async list(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    contentType?: CompanyContentType;
    status?: CompanyContentStatus;
    isDefault?: boolean;
    sortBy?: CompanyContentListSortField;
    direction?: 'asc' | 'desc';
  }): Promise<{ items: AdminCompanyContent[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};
    if (query.contentType) filter.contentType = query.contentType;
    if (query.status) filter.status = query.status;
    if (query.isDefault !== undefined) filter.isDefault = query.isDefault;
    if (query.search?.trim()) {
      const term = escapeRegexLiteral(query.search.trim());
      filter.title = { $regex: term, $options: 'i' };
    }

    const sort = buildListSort(query.sortBy ?? 'sortOrder', query.direction ?? 'asc');
    const [rows, total] = await Promise.all([
      CompanyContent.find(filter).sort(sort).skip(skip).limit(perPage),
      CompanyContent.countDocuments(filter),
    ]);

    return {
      items: rows.map(toAdminCompanyContent),
      pagination: buildPaginationMeta(total, page, perPage),
    };
  },

  async getById(contentId: string): Promise<AdminCompanyContent> {
    return toAdminCompanyContent(await findById(contentId));
  },

  async update(
    contentId: string,
    input: UpdateCompanyContentInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminCompanyContent> {
    const doc = await findById(contentId);

    if (input.title !== undefined) {
      const title = input.title.trim();
      const titleNormalized = normalizeCompanyContentTitle(title);
      if (titleNormalized !== doc.titleNormalized) {
        await assertTitleAvailable(titleNormalized, doc.contentType, doc._id);
      }
      doc.title = title;
      doc.titleNormalized = titleNormalized;
    }
    if (input.description !== undefined) {
      doc.description = input.description?.trim() ? input.description.trim() : null;
    }
    if (input.policies !== undefined) {
      if (doc.contentType !== 'privacy_policy') {
        throw new AppError('Cannot set policies on terms & conditions.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_STRUCTURE);
      }
      doc.policies = normalizePolicyEntries(input.policies);
    }
    if (input.terms !== undefined) {
      if (doc.contentType !== 'terms_conditions') {
        throw new AppError('Cannot set terms on privacy policy.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_STRUCTURE);
      }
      doc.terms = normalizeTermEntries(input.terms);
    }
    if (doc.contentType === 'terms_conditions') {
      doc.moduleType = [];
    }
    if (input.sortOrder !== undefined) doc.sortOrder = input.sortOrder;
    if (input.status !== undefined) doc.status = input.status;

    assertContentStructure({
      contentType: doc.contentType,
      moduleType: doc.contentType === 'terms_conditions' ? [] : doc.moduleType,
      isDefault: doc.isDefault,
      policies: doc.policies,
      terms: doc.terms,
    });

    doc.updatedBy = audit.userId;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await clearConflictingDefaults(doc, audit.userId, session);
        await doc.save({ session });
      });
    } finally {
      await session.endSession();
    }

    return toAdminCompanyContent(doc);
  },

  async setStatus(
    contentId: string,
    status: CompanyContentStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminCompanyContent> {
    const doc = await findById(contentId);
    doc.status = status;
    doc.updatedBy = audit.userId;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await doc.save({ session });
      });
    } finally {
      await session.endSession();
    }
    return toAdminCompanyContent(doc);
  },

  async setDefault(
    contentId: string,
    isDefault: boolean,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminCompanyContent> {
    const doc = await findById(contentId);
    if (doc.contentType !== 'terms_conditions' && doc.contentType !== 'privacy_policy') {
      throw new AppError('Invalid content type for default.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_DEFAULT);
    }
    if (doc.status !== 'active') {
      throw new AppError('Only active templates can be default.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_DEFAULT);
    }
    doc.isDefault = isDefault;
    doc.updatedBy = audit.userId;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await clearConflictingDefaults(doc, audit.userId, session);
        await doc.save({ session });
      });
    } finally {
      await session.endSession();
    }
    return toAdminCompanyContent(doc);
  },

  async softDelete(contentId: string, audit: { userId: Types.ObjectId }): Promise<void> {
    const doc = await findById(contentId);
    doc.isDeleted = true;
    doc.status = 'inactive';
    doc.isDefault = false;
    doc.updatedBy = audit.userId;
    await doc.save();
  },

  async getPublicPrivacyPolicy(): Promise<PublicPrivacyPolicy> {
    const baseFilter = {
      contentType: 'privacy_policy' as const,
      status: 'active' as const,
      isDeleted: false,
    };
    let doc = await CompanyContent.findOne({ ...baseFilter, isDefault: true }).sort({ updatedAt: -1 });
    if (!doc) {
      doc = await CompanyContent.findOne(baseFilter).sort({ updatedAt: -1 });
    }
    if (!doc) {
      throw new AppError('No active privacy policy found.', 404, COMPANY_CONTENT_ERROR_CODES.PRIVACY_NOT_FOUND);
    }
    return toPublicPrivacyPolicy(doc);
  },

  async listActiveTermsTemplates(): Promise<TermsTemplateOption[]> {
    const rows = await CompanyContent.find({
      contentType: 'terms_conditions',
      status: 'active',
      isDeleted: false,
    }).sort({ isDefault: -1, sortOrder: 1, title: 1 });
    return rows.map(toTermsTemplateOption);
  },

  async getActiveTermsTemplate(contentId: string) {
    const doc = await findById(contentId);
    if (doc.contentType !== 'terms_conditions' || doc.status !== 'active') {
      throw new AppError('Invalid or inactive terms template.', 400, COMPANY_CONTENT_ERROR_CODES.INACTIVE_CONTENT);
    }
    return doc;
  },

  async getActivePrivacyPolicyTemplate(contentId: string) {
    const doc = await findById(contentId);
    if (doc.contentType !== 'privacy_policy' || doc.status !== 'active') {
      throw new AppError('Invalid or inactive privacy policy.', 400, COMPANY_CONTENT_ERROR_CODES.INACTIVE_CONTENT);
    }
    return doc;
  },
};