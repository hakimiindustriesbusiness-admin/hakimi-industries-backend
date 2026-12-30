import type { Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { companyContentService } from '../company-contents/company-content.service.js';
import type { OperationalPrivacyPolicySnapshot } from '../company-contents/company-content.types.js';
import { QUOTATION_ERROR_CODES } from './quotation.constants.js';

export type QuotationPrivacyPolicyInput = {
  templateId?: string | null;
  description?: string | null;
  policies: {
    line: string;
  }[];
};

export async function resolveQuotationPrivacyPolicySnapshot(
  input: QuotationPrivacyPolicyInput | null | undefined
): Promise<OperationalPrivacyPolicySnapshot | null> {
  if (input === null || input === undefined) return null;
  if (!input.policies?.length) {
    throw new AppError(
      'At least one policy line is required when privacy policy is provided.',
      400,
      QUOTATION_ERROR_CODES.INVALID_ITEM
    );
  }

  let templateId: Types.ObjectId | null = null;
  let templateName: string | null = null;
  let description: string | null =
    input.description === undefined || input.description === null
      ? null
      : input.description.trim()
        ? input.description.trim()
        : null;

  if (input.templateId) {
    const objectId = assertValidObjectId(input.templateId, 'templateId');
    const template = await companyContentService.getActivePrivacyPolicyTemplate(String(objectId));
    templateId = template._id;
    templateName = template.title;
    if (description === null && template.description) {
      description = template.description;
    }
  }

  const policies = input.policies.map((p) => ({ line: p.line.trim() })).filter((p) => p.line.length > 0);

  if (!policies.length) {
    throw new AppError('Each policy line must not be empty.', 400, QUOTATION_ERROR_CODES.INVALID_ITEM);
  }

  return { templateId, templateName, description, policies };
}