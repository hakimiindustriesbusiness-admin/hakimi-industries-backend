import type { CompanyContentDocument } from './company-content.model.js';
import type { AdminCompanyContent, PublicPrivacyPolicy, TermsTemplateOption } from './company-content.types.js';

export function toAdminCompanyContent(doc: CompanyContentDocument): AdminCompanyContent {
  const base: AdminCompanyContent = {
    _id: doc._id,
    contentType: doc.contentType,
    title: doc.title,
    description: doc.description,
    isDefault: doc.isDefault,
    policies: doc.policies,
    terms: doc.terms,
    status: doc.status,
    sortOrder: doc.sortOrder,
    isDeleted: doc.isDeleted,
    createdBy: doc.createdBy,
    updatedBy: doc.updatedBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
  if (doc.contentType === 'privacy_policy') {
    base.totalPolicies = doc.policies.length;
  } else {
    base.totalTerms = doc.terms.length;
  }
  return base;
}

export function toPublicPrivacyPolicy(doc: CompanyContentDocument): PublicPrivacyPolicy {
  const visible = doc.policies.filter((p) => p.isVisible);
  return {
    title: doc.title,
    description: doc.description,
    policies: visible.map((p) => ({ line: p.line })),
  };
}

export function toTermsTemplateOption(doc: CompanyContentDocument): TermsTemplateOption {
  const visible = doc.terms.filter((t) => t.isVisible);
  return {
    _id: doc._id,
    title: doc.title,
    isDefault: doc.isDefault,
    terms: visible.map((t) => ({ line: t.line })),
  };
}