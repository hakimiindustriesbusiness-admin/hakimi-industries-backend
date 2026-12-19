import type { RoleDocument } from './role.model.js';
import type { ModulePermissionEntry, PublicRole, RolePermissionsList } from './role.types.js';

/** Legacy map-shaped permissions → array (read-only migration in API responses). */
function legacyMapToList(raw: Record<string, Partial<ModulePermissionEntry>>): RolePermissionsList {
  return Object.entries(raw).map(([module, actions]) => ({
    module,
    read: actions.read === true,
    write: actions.write === true,
    view: actions.view === true,
    delete: actions.delete === true,
    update: actions.update === true,
  }));
}

function mapPermissions(role: RoleDocument): RolePermissionsList | null {
  if (role.isAllModuleAccessible) {
    return null;
  }
  const raw = role.permissions;
  if (raw == null) {
    return null;
  }
  if (Array.isArray(raw)) {
    return raw as RolePermissionsList;
  }
  if (typeof raw === 'object') {
    return legacyMapToList(raw as Record<string, Partial<ModulePermissionEntry>>);
  }
  return [];
}

export function toPublicRole(role: RoleDocument): PublicRole {
  return {
    _id: role._id,
    name: role.name,
    slug: role.slug,
    description: role.description,
    isAllModuleAccessible: role.isAllModuleAccessible,
    permissions: mapPermissions(role),
    isActive: role.isActive,
    isDefault: role.isDefault === true,
    createdAt: role.createdAt,
    updatedAt: role.updatedAt,
  };
}
