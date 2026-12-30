import type { NextFunction, Request, Response } from 'express';
import { adminRoleSlugs } from '../../config/env.js';
import { Role } from '../../modules/roles/role.model.js';
import type { ModuleActionKey, RolePermissionsList } from '../../modules/roles/role.types.js';
import { AppError } from '../errors/AppError.js';
import { AUTH_ERROR_CODES } from '../../modules/auth/auth.constants.js';

function hasPermission(
  permissions: RolePermissionsList | null,
  module: string,
  action: ModuleActionKey
): boolean {
  if (!permissions?.length) return false;
  const entry = permissions.find((p) => p.module === module);
  if (!entry) return false;
  if (entry[action]) return true;
  if (action === 'view' && entry.read) return true;
  if (action === 'read' && entry.view) return true;
  return false;
}

/** Enforces stored role permissions for a module action. Admin slugs and all-module roles bypass. */
export function requireModulePermission(module: string, action: ModuleActionKey) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        throw new AppError('Authentication required.', 401, AUTH_ERROR_CODES.UNAUTHORIZED);
      }

      if (adminRoleSlugs.includes(req.auth.roleSlug.toLowerCase())) {
        next();
        return;
      }

      const role = await Role.findById(req.auth.user.roleId);
      if (!role || role.isDeleted || !role.isActive) {
        throw new AppError('Forbidden.', 403, AUTH_ERROR_CODES.FORBIDDEN);
      }

      if (role.isAllModuleAccessible) {
        next();
        return;
      }

      const permissions = Array.isArray(role.permissions)
        ? (role.permissions as RolePermissionsList)
        : null;

      if (hasPermission(permissions, module, action)) {
        next();
        return;
      }

      throw new AppError('Forbidden.', 403, AUTH_ERROR_CODES.FORBIDDEN);
    } catch (err) {
      next(err);
    }
  };
}

export const CATEGORY_MODULE = 'categories';
export const PRODUCT_MODULE = 'products';
export const PRODUCT_SPECIFICATIONS_MODULE = 'product-specifications';
export const PRODUCT_VARIANTS_MODULE = 'product-variants';
export const PRODUCT_PACKAGING_MODULE = 'product-packaging';
export const BUSINESS_CATEGORIES_MODULE = 'business-categories';
export const BUSINESS_CONTACTS_MODULE = 'business-contacts';
export const ENQUIRIES_MODULE = 'enquiries';
export const QUOTATIONS_MODULE = 'quotations';
export const COMPANY_CONTENTS_MODULE = 'company-contents';