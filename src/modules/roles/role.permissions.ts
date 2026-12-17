import { AppError } from '../../shared/errors/AppError.js';
import { ROLE_ERROR_CODES } from './role.constants.js';
import {
  MODULE_ACTION_KEYS,
  type ModulePermissionEntry,
  type RolePermissionsList,
} from './role.types.js';

const MODULE_NAME_PATTERN = /^[a-z][a-z0-9-]*$/;

function hasAnyAction(entry: ModulePermissionEntry): boolean {
  return MODULE_ACTION_KEYS.some((key) => entry[key] === true);
}

export function assertRolePermissionsConfig(
  isAllModuleAccessible: boolean,
  permissions: RolePermissionsList | null | undefined
): RolePermissionsList | null {
  if (isAllModuleAccessible) {
    if (permissions != null && permissions.length > 0) {
      throw new AppError(
        'permissions must be null or omitted when isAllModuleAccessible is true.',
        400,
        ROLE_ERROR_CODES.INVALID_PERMISSIONS
      );
    }
    return null;
  }

  if (!permissions || permissions.length === 0) {
    throw new AppError(
      'permissions array is required when isAllModuleAccessible is false.',
      400,
      ROLE_ERROR_CODES.PERMISSIONS_REQUIRED
    );
  }

  const seen = new Set<string>();
  for (const entry of permissions) {
    if (!MODULE_NAME_PATTERN.test(entry.module)) {
      throw new AppError(
        `Invalid module name "${entry.module}". Use lowercase letters, numbers, and hyphens.`,
        400,
        ROLE_ERROR_CODES.INVALID_PERMISSIONS
      );
    }
    if (seen.has(entry.module)) {
      throw new AppError(
        `Duplicate module "${entry.module}" in permissions.`,
        400,
        ROLE_ERROR_CODES.INVALID_PERMISSIONS
      );
    }
    seen.add(entry.module);

    if (!hasAnyAction(entry)) {
      throw new AppError(
        `Module "${entry.module}" must have at least one action set to true.`,
        400,
        ROLE_ERROR_CODES.INVALID_PERMISSIONS
      );
    }
  }

  return permissions;
}