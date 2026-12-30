import { Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { buildPaginationMeta, parsePagination } from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import { objectStorage } from '../storage/object-storage.service.js';
import {
  ENQUIRY_ERROR_CODES,
  type EnquiryListSortField,
  type EnquiryPurchaseStatus,
  type EnquirySource,
  type EnquiryStatus,
} from './enquiry.constants.js';
import { generateNextEnquiryNumber } from './enquiry.code.js';
import { normalizeAttachmentInput } from './enquiry.attachments.js';
import {
  loadActiveClientForEnquiry,
  loadClientSummary,
  resolveClientSnapshotFromContact,
  resolveManualClientSnapshot,
} from './enquiry.client.js';
import { toAdminEnquiry } from './enquiry.mapper.js';
import { Enquiry, type EnquiryDocument } from './enquiry.model.js';
import { buildValidatedProductLines } from './enquiry.products.js';
import type { AdminEnquiry, EnquiryStatistics } from './enquiry.types.js';
import type { CreateEnquiryInput, UpdateEnquiryInput } from './enquiry.validation.js';

async function findById(id: string): Promise<EnquiryDocument> {
  const objectId = assertValidObjectId(id, 'id');
  const doc = await Enquiry.findById(objectId);
  if (!doc) {
    throw new AppError('Enquiry not found.', 404, ENQUIRY_ERROR_CODES.NOT_FOUND);
  }
  return doc;
}

function mapMongoDuplicate(err: unknown): never {
  if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
    throw new AppError(
      'Duplicate enquiry number.',
      409,
      ENQUIRY_ERROR_CODES.DUPLICATE_NUMBER
    );
  }
  throw err;
}

async function mapDocToAdmin(doc: EnquiryDocument): Promise<AdminEnquiry> {
  const client = doc.clientId ? await loadClientSummary(doc.clientId) : null;
  return toAdminEnquiry(doc, client);
}

function buildListSort(
  sortBy: EnquiryListSortField,
  direction: 'asc' | 'desc'
): Record<string, 1 | -1> {
  const primary = direction === 'desc' ? -1 : 1;
  if (sortBy === 'enquiryDate') {
    return { enquiryDate: direction === 'desc' ? -1 : 1, createdAt: -1, _id: 1 };
  }
  if (sortBy === 'createdAt') {
    return { createdAt: -1, enquiryDate: -1, _id: 1 };
  }
  return { [sortBy]: primary, enquiryDate: -1, _id: 1 };
}

type ListFilters = {
  search?: string;
  enquiryNumber?: string;
  clientName?: string;
  phoneNumber?: string;
  clientId?: string;
  source?: EnquirySource;
  status?: EnquiryStatus;
  purchaseStatus?: EnquiryPurchaseStatus;
  enquiryDateFrom?: Date;
  enquiryDateTo?: Date;
};

function buildListFilter(query: ListFilters): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (query.clientId) {
    filter.clientId = assertValidObjectId(query.clientId, 'clientId');
  }
  if (query.source) filter.source = query.source;
  if (query.status) filter.status = query.status;
  if (query.purchaseStatus) filter.purchaseStatus = query.purchaseStatus;

  if (query.enquiryDateFrom || query.enquiryDateTo) {
    const range: Record<string, Date> = {};
    if (query.enquiryDateFrom) range.$gte = query.enquiryDateFrom;
    if (query.enquiryDateTo) range.$lte = query.enquiryDateTo;
    filter.enquiryDate = range;
  }

  const or: Record<string, unknown>[] = [];
  if (query.search?.trim()) {
    const term = escapeRegexLiteral(query.search.trim());
    if (term) {
      or.push(
        { enquiryNumber: { $regex: term, $options: 'i' } },
        { clientName: { $regex: term, $options: 'i' } },
        { phoneNumber: { $regex: term, $options: 'i' } }
      );
    }
  }
  if (query.enquiryNumber?.trim()) {
    const term = escapeRegexLiteral(query.enquiryNumber.trim());
    if (term) filter.enquiryNumber = { $regex: term, $options: 'i' };
  }
  if (query.clientName?.trim()) {
    const term = escapeRegexLiteral(query.clientName.trim());
    if (term) filter.clientName = { $regex: term, $options: 'i' };
  }
  if (query.phoneNumber?.trim()) {
    const term = escapeRegexLiteral(query.phoneNumber.trim());
    if (term) filter.phoneNumber = { $regex: term, $options: 'i' };
  }
  if (or.length) filter.$or = or;

  return filter;
}

async function resolveClientFieldsForCreate(input: CreateEnquiryInput): Promise<{
  clientId?: Types.ObjectId;
  clientName: string;
  phoneNumber: string;
  email?: string;
}> {
  if (input.clientId) {
    const contact = await loadActiveClientForEnquiry(input.clientId);
    return resolveClientSnapshotFromContact(contact);
  }
  const manual = resolveManualClientSnapshot({
    clientName: input.clientName!,
    phoneNumber: input.phoneNumber!,
    email: input.email,
  });
  return manual;
}

async function resolveClientFieldsForUpdate(
  doc: EnquiryDocument,
  input: UpdateEnquiryInput
): Promise<{
  clientId?: Types.ObjectId;
  clientName: string;
  phoneNumber: string;
  email?: string;
} | null> {
  if (input.clientId) {
    const contact = await loadActiveClientForEnquiry(input.clientId);
    return resolveClientSnapshotFromContact(contact);
  }

  if (input.clientId === null) {
    const manual = resolveManualClientSnapshot({
      clientName: input.clientName ?? doc.clientName,
      phoneNumber: input.phoneNumber ?? doc.phoneNumber,
      email: input.email !== undefined ? input.email : doc.email,
    });
    return { ...manual, clientId: undefined };
  }

  if (
    input.clientName !== undefined ||
    input.phoneNumber !== undefined ||
    input.email !== undefined
  ) {
    return {
      clientId: doc.clientId,
      clientName: input.clientName ?? doc.clientName,
      phoneNumber: input.phoneNumber ?? doc.phoneNumber,
      email: input.email !== undefined ? input.email : doc.email,
    };
  }

  return null;
}

export const enquiryService = {
  async create(
    input: CreateEnquiryInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminEnquiry> {
    const clientFields = await resolveClientFieldsForCreate(input);
    const products = await buildValidatedProductLines(input.products);
    const attachments = (input.attachments ?? []).map((item) =>
      normalizeAttachmentInput(item, audit.userId)
    );

    const doc = new Enquiry({
      enquiryNumber: await generateNextEnquiryNumber(),
      enquiryDate: input.enquiryDate ?? new Date(),
      ...clientFields,
      source: input.source,
      products,
      originalMessage: input.originalMessage,
      attachments,
      status: input.status,
      purchaseStatus: 'pending',
      createdBy: audit.userId,
      updatedBy: audit.userId,
    });

    try {
      await doc.save();
    } catch (err) {
      mapMongoDuplicate(err);
    }

    return mapDocToAdmin(doc);
  },

  async list(query: ListFilters & {
    page?: unknown;
    perPage?: unknown;
    sortBy?: EnquiryListSortField;
    direction?: 'asc' | 'desc';
  }): Promise<{ items: AdminEnquiry[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter = buildListFilter(query);
    const sort = buildListSort(query.sortBy ?? 'enquiryDate', query.direction ?? 'desc');

    const [rows, total] = await Promise.all([
      Enquiry.find(filter).sort(sort).skip(skip).limit(perPage),
      Enquiry.countDocuments(filter),
    ]);

    const items = await Promise.all(rows.map((row) => mapDocToAdmin(row)));
    return { items, pagination: buildPaginationMeta(total, page, perPage) };
  },

  async getById(id: string): Promise<AdminEnquiry> {
    const doc = await findById(id);
    return mapDocToAdmin(doc);
  },

  async update(
    id: string,
    input: UpdateEnquiryInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminEnquiry> {
    const doc = await findById(id);
    if (input.enquiryDate !== undefined) doc.enquiryDate = input.enquiryDate;
    if (input.source !== undefined) doc.source = input.source;
    if (input.originalMessage !== undefined) doc.originalMessage = input.originalMessage;
    if (input.status !== undefined) doc.status = input.status;

    const clientPatch = await resolveClientFieldsForUpdate(doc, input);
    if (clientPatch) {
      doc.clientId = clientPatch.clientId;
      doc.clientName = clientPatch.clientName;
      doc.phoneNumber = clientPatch.phoneNumber;
      doc.email = clientPatch.email;
    }

    if (input.products !== undefined) {
      doc.products = await buildValidatedProductLines(input.products);
    }

    doc.updatedBy = audit.userId;
    await doc.save();
    return mapDocToAdmin(doc);
  },

  async updatePurchaseStatus(
    id: string,
    purchaseStatus: EnquiryPurchaseStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminEnquiry> {
    const doc = await findById(id);
    doc.purchaseStatus = purchaseStatus;
    doc.purchaseStatusUpdatedAt = new Date();
    doc.purchaseStatusUpdatedBy = audit.userId;
    doc.updatedBy = audit.userId;
    await doc.save();
    return mapDocToAdmin(doc);
  },

  async addNote(
    id: string,
    message: string,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminEnquiry> {
    const doc = await findById(id);
    doc.internalNotes.push({
      _id: new Types.ObjectId(),
      message: message.trim(),
      createdBy: audit.userId,
      createdAt: new Date(),
    });
    doc.updatedBy = audit.userId;
    await doc.save();
    return mapDocToAdmin(doc);
  },

  async listNotes(id: string) {
    const doc = await findById(id);
    return doc.internalNotes;
  },

  async deleteAttachment(
    id: string,
    attachmentId: string,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminEnquiry> {
    const doc = await findById(id);
    const aid = assertValidObjectId(attachmentId, 'attachmentId');
    const index = doc.attachments.findIndex((a) => a._id.equals(aid));
    if (index < 0) {
      throw new AppError('Attachment not found.', 404, ENQUIRY_ERROR_CODES.ATTACHMENT_NOT_FOUND);
    }
    const [removed] = doc.attachments.splice(index, 1);
    doc.updatedBy = audit.userId;
    await doc.save();
    try {
      await objectStorage.deleteObject(removed.fileKey);
    } catch {
      // Object may already be removed; enquiry metadata is authoritative.
    }
    return mapDocToAdmin(doc);
  },

  async softDelete(id: string, audit: { userId: Types.ObjectId }): Promise<void> {
    const doc = await findById(id);
    doc.isDeleted = true;
    doc.updatedBy = audit.userId;
    await doc.save();
  },

  async statistics(query: ListFilters): Promise<EnquiryStatistics> {
    const filter = buildListFilter(query);

    const [totalEnquiries, newEnquiries, inProgressEnquiries, closedEnquiries, pendingPurchase, purchased, notPurchased] =
      await Promise.all([
        Enquiry.countDocuments(filter),
        Enquiry.countDocuments({ ...filter, status: 'new' }),
        Enquiry.countDocuments({ ...filter, status: 'in_progress' }),
        Enquiry.countDocuments({ ...filter, status: 'closed' }),
        Enquiry.countDocuments({ ...filter, purchaseStatus: 'pending' }),
        Enquiry.countDocuments({ ...filter, purchaseStatus: 'purchased' }),
        Enquiry.countDocuments({ ...filter, purchaseStatus: 'not_purchased' }),
      ]);

    const purchaseConversionRate =
      totalEnquiries === 0 ? 0 : Math.round((purchased / totalEnquiries) * 10000) / 100;

    return {
      totalEnquiries,
      newEnquiries,
      inProgressEnquiries,
      closedEnquiries,
      pendingPurchase,
      purchased,
      notPurchased,
      purchaseConversionRate,
    };
  },

  async listByClient(
    clientId: string,
    query: { page?: unknown; perPage?: unknown }
  ): Promise<{ items: AdminEnquiry[]; pagination: PaginationMeta }> {
    const objectId = assertValidObjectId(clientId, 'clientId');
    const contact = await loadClientSummary(objectId);
    if (!contact) {
      throw new AppError('Business contact not found.', 404, ENQUIRY_ERROR_CODES.INVALID_CLIENT);
    }

    return this.list({
      ...query,
      clientId,
      sortBy: 'enquiryDate',
      direction: 'desc',
    });
  },
};