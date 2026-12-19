import type { Types } from 'mongoose';

export const MODULE_ACTION_KEYS = ['read', 'write', 'view', 'delete', 'update'] as const;
export type ModuleActionKey = (typeof MODULE_ACTION_KEYS)[number];

/** One module entry in the role permissions array. */
export interface ModulePermissionEntry {
  module: string;
  read: boolean;
  write: boolean;
  view: boolean;
  delete: boolean;
  update: boolean;
}

export type RolePermissionsList = ModulePermissionEntry[];

export interface PublicRole {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  isAllModuleAccessible: boolean;
  /** Null when `isAllModuleAccessible` is true. */
  permissions: RolePermissionsList | null;
  isActive: boolean;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}