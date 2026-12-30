import { Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { buildPaginationMeta, parsePagination } from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import {
  determineSupplyType,
  getRegisteredBusinessState,
  resolvePlaceOfSupply,
} from '../business-profile/business-profile.service.js';
import { Enquiry } from '../enquiries/enquiry.model.js';
import {
  QUOTATION_ERROR_CODES,
  QUOTATION_PDF_TEMPLATE_VERSION,
  QUOTATION_STATUS_VALUES,
  type QuotationListSortField,
  type QuotationStatus,
} from './quotation.constants.js';
import { generateNextQuotationNumber } from './quotation.code.js';
import { calculateQuotationTotals } from './quotation.calculation.js';
import { loadClientForQuotation, resolvePlaceOfSupplyFromSnapshot } from './quotation.client.js';
import { buildQuotationLineItems } from './quotation.items.js';
import { toAdminQuotation } from './quotation.mapper.js';
import { Quotation, type QuotationDocument } from './quotation.model.js';
import {
  createSignedPdfUrl,
  generateQuotationPdfBuffer,
  uploadQuotationPdf,
} from './quotation.pdf.service.js';
import type { AdminQuotation } from './quotation.types.js';
import type {
  CalculateQuotationInput,
  CreateQuotationInput,
  UpdateQuotationInput,
} from './quotation.validation.js';
import {
  assertExpirationDateFields,
  isQuotationPdfStale,
  quotationContentHash,
} from './quotation.utils.js';
import { resolveQuotationPrivacyPolicySnapshot } from './quotation.privacy.js';
import { resolveQuotationTermsSnapshot } from './quotation.terms.js';

const STATUS_TRANSITIONS: Partial<Record<QuotationStatus, QuotationStatus[]>> = {
  draft: ['cancelled', 'expired'],
  sent: ['accepted', 'rejected', 'expired', 'cancelled'],
  accepted: ['cancelled'],
  rejected: ['cancelled'],
  expired: ['cancelled'],
};

async function findById(quotationId: string): Promise<QuotationDocument> {
  const id = assertValidObjectId(quotationId, 'id');
  const doc = await Quotation.findById(id);
  if (!doc) {
    throw new AppError('Quotation not found.', 404, QUOTATION_ERROR_CODES.NOT_FOUND);
  }
  return doc;
}

function mapDuplicate(err: unknown): never {
  if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
    throw new AppError('Duplicate quotation number.', 409, QUOTATION_ERROR_CODES.DUPLICATE_NUMBER);
  }
  throw err;
}

function assertStatusTransition(current: QuotationStatus, next: QuotationStatus): void {
  if (current === next) return;
  const allowed = STATUS_TRANSITIONS[current] ?? [];
  if (!allowed.includes(next)) {
    throw new AppError(
      `Cannot change status from ${current} to ${next}.`,
      400,
      QUOTATION_ERROR_CODES.INVALID_STATUS_TRANSITION
    );
  }
}

async function buildSupplyContext(
  clientSnapshot: AdminQuotation['clientSnapshot'],
  override?: { placeOfSupplyState?: string; placeOfSupplyStateCode?: string }
) {
  const business = await getRegisteredBusinessState();
  const posInput = resolvePlaceOfSupplyFromSnapshot(clientSnapshot, override);
  const place = await resolvePlaceOfSupply(posInput);
  const supplyType = determineSupplyType(business.registeredStateCode, place.placeOfSupplyStateCode);
  return { place, supplyType, business };
}

async function validateEnquiry(enquiryId: string | null, clientId: Types.ObjectId): Promise<void> {
  if (!enquiryId) return;
  const id = assertValidObjectId(enquiryId, 'enquiryId');
  const enquiry = await Enquiry.findById(id);
  if (!enquiry || enquiry.isDeleted) {
    throw new AppError('Invalid enquiry.', 400, QUOTATION_ERROR_CODES.INVALID_ENQUIRY);
  }
  if (enquiry.clientId && !enquiry.clientId.equals(clientId)) {
    throw new AppError('Enquiry does not belong to the selected client.', 400, QUOTATION_ERROR_CODES.INVALID_ENQUIRY);
  }
}

function markPdfStale(doc: QuotationDocument): void {
  if (doc.pdf.status === 'generated') {
    doc.pdf.status = 'stale';
  }
}

function defaultPdfMeta() {
  return {
    currentVersion: 0,
    storageKey: '',
    fileName: '',
    generatedAt: null,
    templateVersion: '',
    status: 'pending' as const,
    sourceUpdatedAt: null,
    contentHash: null,
  };
}

export const quotationService = {
  async create(
    input: CreateQuotationInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminQuotation> {
    const client = await loadClientForQuotation(input.clientId);
    await validateEnquiry(input.enquiryId, client._id);

    const { place, supplyType } = await buildSupplyContext(client.snapshot, {
      placeOfSupplyState: input.placeOfSupplyState,
      placeOfSupplyStateCode: input.placeOfSupplyStateCode,
    });

    const items = await buildQuotationLineItems(input.items, supplyType);
    const totals = calculateQuotationTotals(items);
    const termsSnapshot =
      input.termsAndConditions === undefined
        ? null
        : await resolveQuotationTermsSnapshot(input.termsAndConditions);
    const privacySnapshot =
      input.privacyPolicy === undefined
        ? null
        : await resolveQuotationPrivacyPolicySnapshot(input.privacyPolicy);

    assertExpirationDateFields(input.expirationDate, input.includeExpirationDateInPdf);

    const doc = new Quotation({
      quotationNumber: await generateNextQuotationNumber(),
      enquiryId: input.enquiryId ? assertValidObjectId(input.enquiryId, 'enquiryId') : null,
      clientId: client._id,
      quotationDate: new Date(),
      expirationDate: input.expirationDate,
      includeExpirationDateInPdf: input.includeExpirationDateInPdf,
      currency: input.currency,
      clientSnapshot: client.snapshot,
      placeOfSupplyState: place.placeOfSupplyState,
      placeOfSupplyStateCode: place.placeOfSupplyStateCode,
      supplyType,
      items,
      ...totals,
      termsAndConditions: termsSnapshot,
      privacyPolicy: privacySnapshot,
      customerNotes: input.customerNotes,
      internalNotes: input.internalNotes,
      status: 'draft',
      pdf: defaultPdfMeta(),
      pdfVersions: [],
      deliveryHistory: [],
      createdBy: audit.userId,
      updatedBy: audit.userId,
    });

    try {
      await doc.save();
    } catch (err) {
      mapDuplicate(err);
    }

    if (input.enquiryId) {
      await Enquiry.updateOne(
        { _id: assertValidObjectId(input.enquiryId, 'enquiryId') },
        { $set: { status: 'quotation_created', updatedBy: audit.userId } }
      );
    }

    return toAdminQuotation(doc);
  },

  async statistics(query: {
    search?: string;
    customerName?: string;
    clientId?: string;
    enquiryId?: string;
    status?: QuotationStatus;
    quotationDateFrom?: Date;
    quotationDateTo?: Date;
  }) {
    const filter: Record<string, unknown> = {};
    if (query.clientId) filter.clientId = assertValidObjectId(query.clientId, 'clientId');
    if (query.enquiryId) filter.enquiryId = assertValidObjectId(query.enquiryId, 'enquiryId');
    if (query.status) filter.status = query.status;
    if (query.quotationDateFrom || query.quotationDateTo) {
      const range: Record<string, Date> = {};
      if (query.quotationDateFrom) range.$gte = query.quotationDateFrom;
      if (query.quotationDateTo) range.$lte = query.quotationDateTo;
      filter.quotationDate = range;
    }
    if (query.search?.trim()) {
      const term = escapeRegexLiteral(query.search.trim());
      filter.$or = [
        { quotationNumber: { $regex: term, $options: 'i' } },
        { 'clientSnapshot.contactName': { $regex: term, $options: 'i' } },
        { 'clientSnapshot.phoneNumber': { $regex: term, $options: 'i' } },
      ];
    }
    if (query.customerName?.trim()) {
      const term = escapeRegexLiteral(query.customerName.trim());
      filter['clientSnapshot.contactName'] = { $regex: term, $options: 'i' };
    }

    const rows = await Quotation.aggregate<{ _id: QuotationStatus; count: number }>([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const byStatus = Object.fromEntries(
      QUOTATION_STATUS_VALUES.map((status) => [status, 0])
    ) as Record<QuotationStatus, number>;

    let total = 0;
    for (const row of rows) {
      if (row._id && byStatus[row._id] !== undefined) {
        byStatus[row._id] = row.count;
        total += row.count;
      }
    }

    return { total, byStatus };
  },

  async list(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    quotationNumber?: string;
    customerName?: string;
    phoneNumber?: string;
    clientId?: string;
    enquiryId?: string;
    status?: QuotationStatus;
    quotationDateFrom?: Date;
    quotationDateTo?: Date;
    sortBy?: QuotationListSortField | 'quotationDate';
    direction?: 'asc' | 'desc';
  }): Promise<{ items: AdminQuotation[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};
    if (query.clientId) filter.clientId = assertValidObjectId(query.clientId, 'clientId');
    if (query.enquiryId) filter.enquiryId = assertValidObjectId(query.enquiryId, 'enquiryId');
    if (query.status) filter.status = query.status;
    if (query.quotationDateFrom || query.quotationDateTo) {
      const range: Record<string, Date> = {};
      if (query.quotationDateFrom) range.$gte = query.quotationDateFrom;
      if (query.quotationDateTo) range.$lte = query.quotationDateTo;
      filter.quotationDate = range;
    }
    if (query.search?.trim()) {
      const term = escapeRegexLiteral(query.search.trim());
      filter.$or = [
        { quotationNumber: { $regex: term, $options: 'i' } },
        { 'clientSnapshot.contactName': { $regex: term, $options: 'i' } },
        { 'clientSnapshot.phoneNumber': { $regex: term, $options: 'i' } },
      ];
    }
    if (query.quotationNumber?.trim()) {
      const term = escapeRegexLiteral(query.quotationNumber.trim());
      filter.quotationNumber = { $regex: term, $options: 'i' };
    }
    if (query.customerName?.trim()) {
      const term = escapeRegexLiteral(query.customerName.trim());
      filter['clientSnapshot.contactName'] = { $regex: term, $options: 'i' };
    }
    if (query.phoneNumber?.trim()) {
      const term = escapeRegexLiteral(query.phoneNumber.trim());
      filter['clientSnapshot.phoneNumber'] = { $regex: term, $options: 'i' };
    }

    const sortField = query.sortBy ?? 'quotationDate';
    const direction = query.direction === 'asc' ? 1 : -1;
    const sortKey =
      sortField === 'customerName'
        ? 'clientSnapshot.contactName'
        : sortField === 'grandTotal'
          ? 'grandTotal'
          : sortField;
    const sort: Record<string, 1 | -1> = { [sortKey]: direction, createdAt: -1 };

    const [rows, total] = await Promise.all([
      Quotation.find(filter).sort(sort).skip(skip).limit(perPage),
      Quotation.countDocuments(filter),
    ]);

    return {
      items: rows.map(toAdminQuotation),
      pagination: buildPaginationMeta(total, page, perPage),
    };
  },

  async getById(quotationId: string): Promise<AdminQuotation> {
    return toAdminQuotation(await findById(quotationId));
  },

  async update(
    quotationId: string,
    input: UpdateQuotationInput,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminQuotation> {
    const doc = await findById(quotationId);
    if (doc.status !== 'draft') {
      throw new AppError(
        'Only draft quotations can be edited.',
        400,
        QUOTATION_ERROR_CODES.NOT_EDITABLE
      );
    }

    let supplyType = doc.supplyType;
    if (input.placeOfSupplyStateCode || input.placeOfSupplyState) {
      const { place, supplyType: nextSupply } = await buildSupplyContext(doc.clientSnapshot, {
        placeOfSupplyState: input.placeOfSupplyState,
        placeOfSupplyStateCode: input.placeOfSupplyStateCode,
      });
      doc.placeOfSupplyState = place.placeOfSupplyState;
      doc.placeOfSupplyStateCode = place.placeOfSupplyStateCode;
      supplyType = nextSupply;
      doc.supplyType = supplyType;
    }

    if (input.currency !== undefined) doc.currency = input.currency.toUpperCase();
    if (input.termsAndConditions !== undefined) {
      doc.termsAndConditions = await resolveQuotationTermsSnapshot(input.termsAndConditions);
    }
    if (input.privacyPolicy !== undefined) {
      doc.privacyPolicy = await resolveQuotationPrivacyPolicySnapshot(input.privacyPolicy);
    }
    if (input.customerNotes !== undefined) doc.customerNotes = input.customerNotes;
    if (input.internalNotes !== undefined) doc.internalNotes = input.internalNotes;
    if (input.expirationDate !== undefined) doc.expirationDate = input.expirationDate;
    if (input.includeExpirationDateInPdf !== undefined) {
      doc.includeExpirationDateInPdf = input.includeExpirationDateInPdf;
    }
    assertExpirationDateFields(doc.expirationDate, doc.includeExpirationDateInPdf);

    if (input.items) {
      doc.items = await buildQuotationLineItems(input.items, supplyType);
      const totals = calculateQuotationTotals(doc.items);
      Object.assign(doc, totals);
    }

    markPdfStale(doc);
    doc.updatedBy = audit.userId;
    await doc.save();
    return toAdminQuotation(doc);
  },

  async updateStatus(
    quotationId: string,
    status: QuotationStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminQuotation> {
    if (status === 'sent') {
      throw new AppError(
        'sent status can only be set via POST /quotations/:id/send.',
        400,
        QUOTATION_ERROR_CODES.INVALID_STATUS_TRANSITION
      );
    }
    const doc = await findById(quotationId);
    assertStatusTransition(doc.status, status);
    doc.status = status;
    doc.updatedBy = audit.userId;
    await doc.save();
    return toAdminQuotation(doc);
  },

  async softDelete(quotationId: string, audit: { userId: Types.ObjectId }): Promise<void> {
    const doc = await findById(quotationId);
    doc.isDeleted = true;
    doc.updatedBy = audit.userId;
    await doc.save();
  },

  async calculatePreview(quotationId: string, input: CalculateQuotationInput) {
    const doc = await findById(quotationId);
    let supplyType = doc.supplyType;
    let placeOfSupplyState = doc.placeOfSupplyState;
    let placeOfSupplyStateCode = doc.placeOfSupplyStateCode;

    if (input.placeOfSupplyState || input.placeOfSupplyStateCode) {
      const resolved = await buildSupplyContext(doc.clientSnapshot, {
        placeOfSupplyState: input.placeOfSupplyState,
        placeOfSupplyStateCode: input.placeOfSupplyStateCode,
      });
      supplyType = resolved.supplyType;
      placeOfSupplyState = resolved.place.placeOfSupplyState;
      placeOfSupplyStateCode = resolved.place.placeOfSupplyStateCode;
    }

    const items = input.items
      ? await buildQuotationLineItems(input.items, supplyType)
      : doc.items;
    const totals = calculateQuotationTotals(items);

    return {
      items,
      ...totals,
      supplyType,
      placeOfSupplyState,
      placeOfSupplyStateCode,
    };
  },

  async generatePdf(
    quotationId: string,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminQuotation> {
    const doc = await findById(quotationId);
    const { legalName } = await getRegisteredBusinessState();
    const businessLegalName = legalName.trim() || 'Hakimi Industries';
    const admin = toAdminQuotation(doc);

    let buffer: Buffer;
    try {
      buffer = await generateQuotationPdfBuffer(admin, businessLegalName);
    } catch (err) {
      doc.pdf.status = 'failed';
      doc.updatedBy = audit.userId;
      await doc.save();
      throw err;
    }

    const nextVersion = doc.pdf.currentVersion + 1;
    const { storageKey, fileName } = await uploadQuotationPdf(
      admin.quotationNumber,
      nextVersion,
      buffer
    );

    const now = new Date();
    const contentHash = quotationContentHash({
      items: admin.items,
      clientSnapshot: admin.clientSnapshot,
      placeOfSupplyStateCode: admin.placeOfSupplyStateCode,
      supplyType: admin.supplyType,
      termsAndConditions: admin.termsAndConditions,
      privacyPolicy: admin.privacyPolicy,
      customerNotes: admin.customerNotes,
      expirationDate: admin.expirationDate,
      includeExpirationDateInPdf: admin.includeExpirationDateInPdf,
      totals: { grandTotal: admin.grandTotal },
    });

    doc.pdfVersions.push({
      version: nextVersion,
      storageKey,
      fileName,
      generatedAt: now,
      templateVersion: QUOTATION_PDF_TEMPLATE_VERSION,
      generatedBy: audit.userId,
      reason: null,
      createdAt: now,
    });

    doc.pdf.currentVersion = nextVersion;
    doc.pdf.storageKey = storageKey;
    doc.pdf.fileName = fileName;
    doc.pdf.generatedAt = now;
    doc.pdf.templateVersion = QUOTATION_PDF_TEMPLATE_VERSION;
    doc.pdf.status = 'generated';
    doc.pdf.sourceUpdatedAt = doc.updatedAt ?? now;
    doc.pdf.contentHash = contentHash;
    doc.updatedBy = audit.userId;
    await doc.save();

    return toAdminQuotation(doc);
  },

  async getCurrentPdfUrl(quotationId: string): Promise<{
    fileName: string;
    version: number;
    downloadUrl: string;
    stale: boolean;
  }> {
    const admin = toAdminQuotation(await findById(quotationId));
    if (admin.pdf.status !== 'generated' || !admin.pdf.storageKey) {
      throw new AppError('Quotation PDF not found.', 404, QUOTATION_ERROR_CODES.PDF_NOT_GENERATED);
    }
    const stale = isQuotationPdfStale(admin);
    const downloadUrl = await createSignedPdfUrl(admin.pdf.storageKey);
    return {
      fileName: admin.pdf.fileName,
      version: admin.pdf.currentVersion,
      downloadUrl,
      stale,
    };
  },

  async listPdfVersions(quotationId: string) {
    const doc = await findById(quotationId);
    return doc.pdfVersions;
  },

  async getPdfVersionUrl(quotationId: string, version: number) {
    const doc = await findById(quotationId);
    const row = doc.pdfVersions.find((v) => v.version === version);
    if (!row) {
      throw new AppError('PDF version not found.', 404, QUOTATION_ERROR_CODES.PDF_NOT_GENERATED);
    }
    const downloadUrl = await createSignedPdfUrl(row.storageKey);
    return { version: row.version, fileName: row.fileName, downloadUrl, generatedAt: row.generatedAt };
  },

  async send(
    quotationId: string,
    input: {
      channel?: 'whatsapp' | 'email';
      recipient?: string;
      message?: string;
      subject?: string;
    },
    audit: { userId: Types.ObjectId }
  ): Promise<never> {
    const doc = await findById(quotationId);
    const admin = toAdminQuotation(doc);
    if (admin.pdf.status !== 'generated' || !admin.pdf.storageKey) {
      throw new AppError('Quotation PDF not found.', 404, QUOTATION_ERROR_CODES.PDF_NOT_GENERATED);
    }
    if (isQuotationPdfStale(admin)) {
      throw new AppError('PDF is stale. Regenerate before sending.', 409, QUOTATION_ERROR_CODES.PDF_STALE);
    }

    const channel = input.channel ?? 'email';
    const recipient =
      input.recipient?.trim() || admin.clientSnapshot.email || admin.clientSnapshot.phoneNumber;
    const errorMessage = 'Delivery is not implemented yet.';
    const createdAt = new Date();

    doc.deliveryHistory.push({
      channel,
      recipient,
      message: input.message ?? null,
      subject: input.subject ?? null,
      status: 'failed',
      pdfVersion: admin.pdf.currentVersion,
      pdfStorageKey: admin.pdf.storageKey,
      pdfUrl: null,
      sentAt: null,
      errorMessage,
      createdBy: audit.userId,
      createdAt,
    });
    doc.updatedBy = audit.userId;
    await doc.save();

    throw new AppError(errorMessage, 501, QUOTATION_ERROR_CODES.DELIVERY_NOT_IMPLEMENTED);
  },

  async listDeliveryHistory(quotationId: string) {
    const doc = await findById(quotationId);
    return doc.deliveryHistory;
  },
};