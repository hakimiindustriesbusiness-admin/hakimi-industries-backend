import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { RolePermissionsList } from './role.types.js';

export interface IRole {
  name: string;
  slug: string;
  description?: string;
  isAllModuleAccessible: boolean;
  permissions: RolePermissionsList | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type RoleDocument = IRole & Document<Types.ObjectId>;

const roleSchema = new Schema<RoleDocument>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    description: { type: String, trim: true },
    isAllModuleAccessible: { type: Boolean, default: false },
    permissions: { type: Schema.Types.Mixed, default: null },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

roleSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const Role = mongoose.model<RoleDocument>('Role', roleSchema);