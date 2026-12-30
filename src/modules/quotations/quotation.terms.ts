import type { Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { companyContentService } from '../company-contents/company-content.service.js';
import { QUOTATION_ERROR_CODES } from './quotation.constants.js';
import type { OperationalTermsSnapshot } from '../company-contents/company-content.types.js';

export type QuotationTermsInput = {
  templateId?: string | null;
  terms: {
    line: string;
  }[];
};

export async function resolveQuotationTermsSnapshot(
  input: QuotationTermsInput | null | undefined
): Promise<OperationalTermsSnapshot | null> {
  if (input === null || input === undefined) return null;
  if (!input.terms?.length) {
    throw new AppError('At least one term is required when terms are provided.', 400, QUOTATION_ERROR_CODES.INVALID_ITEM);
  }

  let templateId: Types.ObjectId | null = null;
  let templateName: string | null = null;

  if (input.templateId) {
    const objectId = assertValidObjectId(input.templateId, 'templateId');
    const template = await companyContentService.getActiveTermsTemplate(String(objectId));
    templateId = template._id;
    templateName = template.title;
  }

  const terms = input.terms.map((t) => ({ line: t.line.trim() })).filter((t) => t.line.length > 0);

  if (!terms.length) {
    throw new AppError('Each term line must not be empty.', 400, QUOTATION_ERROR_CODES.INVALID_ITEM);
  }

  return { templateId, templateName, terms };
}