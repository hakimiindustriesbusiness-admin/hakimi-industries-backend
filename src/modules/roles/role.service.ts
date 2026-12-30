import mongoose, { type Types } from 'mongoose';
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

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: number }).code === 11000
  );
}

/** Unset default on every other non-deleted role (single-default invariant). */
async function clearDefaultOnOtherRoles(
  exceptRoleId?: Types.ObjectId,
  session?: mongoose.ClientSession
): Promise<void> {
  const filter: Record<string, unknown> = {
    isDefault: true,
    isDeleted: false,
  };
  if (exceptRoleId) {
    filter._id = { $ne: exceptRoleId };
  }
  const opts = session ? { session } : {};
  await Role.updateMany(filter, { $set: { isDefault: false } }, opts);
}

async function runWithOptionalTransaction<T>(
  fn: (session: mongoose.ClientSession) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    try {
      let result!: T;
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      return result;
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.includes('Transaction numbers are only allowed on a replica set') ||
          err.message.includes('replica set'))
      ) {
        return await fn(session);
      }
      throw err;
    }
  } finally {
    await session.endSession();
  }
}

export const roleService = {
  async listRoles(query: { isActive?: boolean }): Promise<PublicRole[]> {
    const filter: Record<string, unknown> = {};
    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }
    const roles = await Role.find(filter).sort({ name: 1, _id: 1 });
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
    isDefault?: boolean;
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

    const isDefault = input.isDefault === true;

    const createPayload = {
      name: input.name,
      slug,
      description: input.description,
      isAllModuleAccessible: input.isAllModuleAccessible,
      permissions,
      isActive: input.isActive,
      isDefault,
    };

    try {
      const role = isDefault
        ? await runWithOptionalTransaction(async (session) => {
            await clearDefaultOnOtherRoles(undefined, session);
            const created = await Role.create([createPayload], { session });
            return created[0]!;
          })
        : await Role.create(createPayload);
      return toPublicRole(role);
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        throw new AppError(
          'Only one default role is allowed.',
          409,
          ROLE_ERROR_CODES.IS_DEFAULT
        );
      }
      throw err;
    }
  },

  async updateRole(
    roleId: string,
    input: {
      name?: string;
      slug?: string;
      description?: string;
      isAllModuleAccessible?: boolean;
      permissions?: RolePermissionsList | null;
      isActive?: boolean;
      isDefault?: boolean;
    }
  ): Promise<PublicRole> {
    const id = assertValidObjectId(roleId, 'roleId');
    const role = await Role.findById(id);
    if (!role) {
      throw new AppError('Role not found.', 404, ROLE_ERROR_CODES.NOT_FOUND);
    }

    if (input.slug !== undefined) {
      const slug = input.slug.toLowerCase().trim();
      if (slug !== role.slug) {
        const existing = await Role.findOne({ slug }).setOptions({ includeDeleted: true });
        if (existing && !existing._id.equals(id)) {
          throw new AppError(
            'A role with this slug already exists.',
            409,
            ROLE_ERROR_CODES.DUPLICATE_SLUG
          );
        }
        role.slug = slug;
      }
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

    if (input.isDefault === false) {
      role.isDefault = false;
    }

    try {
      if (input.isDefault === true) {
        await runWithOptionalTransaction(async (session) => {
          await clearDefaultOnOtherRoles(id, session);
          role.isDefault = true;
          await role.save({ session });
        });
      } else {
        await role.save();
      }
      const refreshed = await Role.findById(id);
      if (!refreshed) {
        throw new AppError('Role not found.', 404, ROLE_ERROR_CODES.NOT_FOUND);
      }
      return toPublicRole(refreshed);
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        throw new AppError(
          'Only one default role is allowed.',
          409,
          ROLE_ERROR_CODES.IS_DEFAULT
        );
      }
      throw err;
    }
  },

  async deleteRole(roleId: string): Promise<void> {
    const id = assertValidObjectId(roleId, 'roleId');
    const role = await Role.findById(id);
    if (!role) {
      throw new AppError('Role not found.', 404, ROLE_ERROR_CODES.NOT_FOUND);
    }

    if (role.isDefault) {
      throw new AppError(
        'The default role cannot be deleted.',
        409,
        ROLE_ERROR_CODES.IS_DEFAULT
      );
    }

    role.isDeleted = true;
    role.isActive = false;
    await role.save();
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