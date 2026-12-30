import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  COMPANY_CONTENT_MODULE_TYPES,
  COMPANY_CONTENT_STATUS_VALUES,
  COMPANY_CONTENT_TYPES,
  type CompanyContentModuleType,
  type CompanyContentStatus,
  type CompanyContentType,
} from './company-content.constants.js';
import type { CompanyContentPolicyEntry, CompanyContentTermEntry } from './company-content.types.js';

export interface ICompanyContent {
  contentType: CompanyContentType;
  title: string;
  titleNormalized: string;
  description: string | null;
  moduleType: CompanyContentModuleType[];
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
}

export type CompanyContentDocument = ICompanyContent & Document<Types.ObjectId>;

const policyEntrySchema = new Schema<CompanyContentPolicyEntry>(
  {
    line: { type: String, required: true, trim: true },
    isVisible: { type: Boolean, default: true },
  },
  { _id: true }
);

const termEntrySchema = new Schema<CompanyContentTermEntry>(
  {
    line: { type: String, required: true, trim: true },
    isVisible: { type: Boolean, default: true },
  },
  { _id: true }
);

const companyContentSchema = new Schema<CompanyContentDocument>(
  {
    contentType: { type: String, enum: COMPANY_CONTENT_TYPES, required: true, index: true },
    title: { type: String, required: true, trim: true },
    titleNormalized: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, default: null },
    moduleType: { type: [String], enum: COMPANY_CONTENT_MODULE_TYPES, default: [] },
    isDefault: { type: Boolean, default: false, index: true },
    policies: { type: [policyEntrySchema], default: [] },
    terms: { type: [termEntrySchema], default: [] },
    status: { type: String, enum: COMPANY_CONTENT_STATUS_VALUES, default: 'active', index: true },
    sortOrder: { type: Number, default: 0, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, collection: 'company_contents' }
);

companyContentSchema.index({ contentType: 1, isDeleted: 1 });
companyContentSchema.index({ titleNormalized: 1, contentType: 1, isDeleted: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
companyContentSchema.index({ status: 1, isDeleted: 1 });
companyContentSchema.index({ moduleType: 1, status: 1, isDeleted: 1 });

companyContentSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const CompanyContent = mongoose.model<CompanyContentDocument>('CompanyContent', companyContentSchema);