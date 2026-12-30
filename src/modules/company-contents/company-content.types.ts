import type { Types } from 'mongoose';
import type { CompanyContentStatus, CompanyContentType } from './company-content.constants.js';

export interface CompanyContentPolicyEntry {
  _id: Types.ObjectId;
  line: string;
  isVisible: boolean;
}

export interface CompanyContentTermEntry {
  _id: Types.ObjectId;
  line: string;
  isVisible: boolean;
}

export interface AdminCompanyContent {
  _id: Types.ObjectId;
  contentType: CompanyContentType;
  title: string;
  description: string | null;
  isDefault: boolean;
  policies: CompanyContentPolicyEntry[];
  terms: CompanyContentTermEntry[];
  status: CompanyContentStatus;
  sortOrder: number;
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  totalPolicies?: number;
  totalTerms?: number;
}

export interface PublicPrivacyPolicy {
  title: string;
  description: string | null;
  policies: Pick<CompanyContentPolicyEntry, 'line'>[];
}

export interface TermsTemplateOption {
  _id: Types.ObjectId;
  title: string;
  isDefault: boolean;
  terms: Pick<CompanyContentTermEntry, 'line'>[];
}

/** Terms snapshot stored on quotations/orders/invoices. */
export interface OperationalTermsSnapshot {
  templateId: Types.ObjectId | null;
  templateName: string | null;
  terms: {
    line: string;
  }[];
}

/** Privacy policy snapshot stored on quotations/orders/invoices. */
export interface OperationalPrivacyPolicySnapshot {
  templateId: Types.ObjectId | null;
  templateName: string | null;
  description: string | null;
  policies: {
    line: string;
  }[];
}