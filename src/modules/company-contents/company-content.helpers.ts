import { Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import {
  COMPANY_CONTENT_ERROR_CODES,
  type CompanyContentModuleType,
  type CompanyContentType,
} from './company-content.constants.js';
import type {
  CompanyContentPolicyEntry,
  CompanyContentTermEntry,
} from './company-content.types.js';

export function normalizeCompanyContentTitle(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeLineEntries<T extends { line: string; isVisible: boolean; _id?: string }>(
  entries: T[]
): { _id: Types.ObjectId; line: string; isVisible: boolean }[] {
  return (entries ?? []).map((entry) => ({
    _id: entry._id ? new Types.ObjectId(entry._id) : new Types.ObjectId(),
    line: entry.line.trim(),
    isVisible: entry.isVisible,
  }));
}

export function normalizePolicyEntries(
  entries: {
    line: string;
    isVisible: boolean;
    _id?: string;
  }[]
): CompanyContentPolicyEntry[] {
  return normalizeLineEntries(entries);
}

export function normalizeTermEntries(
  entries: {
    line: string;
    isVisible: boolean;
    _id?: string;
  }[]
): CompanyContentTermEntry[] {
  return normalizeLineEntries(entries);
}

export function assertContentStructure(input: {
  contentType: CompanyContentType;
  moduleType: CompanyContentModuleType[];
  isDefault: boolean;
  policies: CompanyContentPolicyEntry[];
  terms: CompanyContentTermEntry[];
}): void {
  const moduleType = input.moduleType ?? [];
  const policies = input.policies ?? [];
  const terms = input.terms ?? [];

  if (input.contentType === 'privacy_policy') {
    if (moduleType.length > 0) {
      throw new AppError('Privacy policy cannot have moduleType.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_STRUCTURE);
    }
    if (terms.length > 0) {
      throw new AppError('Privacy policy cannot include terms.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_STRUCTURE);
    }
    if (policies.length < 1) {
      throw new AppError('At least one policy is required.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_STRUCTURE);
    }
    return;
  }

  if (policies.length > 0) {
    throw new AppError('Terms & conditions cannot include policies.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_STRUCTURE);
  }
  if (moduleType.length > 0) {
    throw new AppError('Terms & conditions cannot have applicable modules.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_STRUCTURE);
  }
  if (terms.length < 1) {
    throw new AppError('At least one term is required.', 400, COMPANY_CONTENT_ERROR_CODES.INVALID_STRUCTURE);
  }
}