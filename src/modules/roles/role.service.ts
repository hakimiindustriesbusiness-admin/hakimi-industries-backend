import type { Types } from 'mongoose';
import { Role } from './role.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { USER_ERROR_CODES } from '../users/user.constants.js';
import { AUTH_ERROR_CODES } from '../auth/auth.constants.js';
import { ROLE_ERROR_CODES } from './role.constants.js';
import { toPublicRole } from './role.mapper.js';
import type { PublicRole } from './role.types.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import { assertRolePermissionsConfig } from './role.permissions.js';
import type { RolePermissionsList } from './role.types.js';

export const roleService = {
  async listRoles(query: { isActive?: boolean }): Promise<PublicRole[]> {
    const filter: Record<string, unknown> = {};
    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }
    const roles = await Role.find(filter).sort({ name: 1 });
    return roles.map(toPublicRole);
  },

  async getRoleById(roleId: string): Promise<PublicRole> {
    const id = assertValidObjectId(roleId, 'roleId');
    const role = await Role.findById(id);
    if (!role) {
      throw new AppError('Role not found.', 404, ROLE_ERROR_CODES.NOT_FOUND);
    }
    return toPublicRole(role);
  },

  async createRole(input: {
    name: string;
    slug: string;
    description?: string;
    isAllModuleAccessible: boolean;
    permissions?: RolePermissionsList | null;
    isActive: boolean;
  }): Promise<PublicRole> {
    const slug = input.slug.toLowerCase().trim();
    const existing = await Role.findOne({ slug }).setOptions({ includeDeleted: true });
    if (existing) {
      throw new AppError(
        'A role with this slug already exists.',
        409,
        ROLE_ERROR_CODES.DUPLICATE_SLUG
      );
    }

    const permissions = assertRolePermissionsConfig(
      input.isAllModuleAccessible,
      input.permissions ?? null
    );

    const role = await Role.create({
      name: input.name,
      slug,
      description: input.description,
      isAllModuleAccessible: input.isAllModuleAccessible,
      permissions,
      isActive: input.isActive,
    });
    return toPublicRole(role);
  },

  async updateRole(
    roleId: string,
    input: {
      name?: string;
      description?: string;
      isAllModuleAccessible?: boolean;
      permissions?: RolePermissionsList | null;
      isActive?: boolean;
    }
  ): Promise<PublicRole> {
    const id = assertValidObjectId(roleId, 'roleId');
    const role = await Role.findById(id);
    if (!role) {
      throw new AppError('Role not found.', 404, ROLE_ERROR_CODES.NOT_FOUND);
    }

    const nextAll = input.isAllModuleAccessible ?? role.isAllModuleAccessible;
    let nextPermissions: RolePermissionsList | null | undefined = input.permissions;
    if (input.isAllModuleAccessible === true) {
      nextPermissions = null;
    } else if (nextPermissions === undefined && !nextAll) {
      nextPermissions = role.permissions;
    }

    const permissions = assertRolePermissionsConfig(nextAll, nextPermissions ?? null);

    if (input.name !== undefined) role.name = input.name;
    if (input.description !== undefined) role.description = input.description;
    role.isAllModuleAccessible = nextAll;
    role.permissions = permissions;
    if (input.isActive !== undefined) role.isActive = input.isActive;

    await role.save();
    return toPublicRole(role);
  },

  async assertAssignableRole(roleId: Types.ObjectId): Promise<void> {
    const role = await Role.findById(roleId);
    if (!role) {
      throw new AppError('Role not found.', 400, USER_ERROR_CODES.INVALID_ROLE);
    }
    if (role.isDeleted) {
      throw new AppError('Role is not available.', 400, USER_ERROR_CODES.INVALID_ROLE);
    }
    if (!role.isActive) {
      throw new AppError('Role is inactive.', 400, USER_ERROR_CODES.INVALID_ROLE);
    }
  },

  async assertLoginRole(roleId: Types.ObjectId): Promise<void> {
    const role = await Role.findById(roleId).setOptions({ includeDeleted: true });
    if (!role || role.isDeleted || !role.isActive) {
      throw new AppError(
        'Invalid email or password.',
        401,
        AUTH_ERROR_CODES.INVALID_CREDENTIALS
      );
    }
  },
};