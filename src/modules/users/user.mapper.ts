import type { UserDocument } from './user.model.js';
import type { PublicUser, UserProfileImage } from './user.types.js';
import type { RoleDocument } from '../roles/role.model.js';

type UserWithRole = UserDocument & {
  roleId?: RoleDocument | UserDocument['roleId'];
};

type LegacyProfileImage = {
  key?: string;
  url?: string;
  profileImageKey?: string;
  profileImageURL?: string;
};

export function normalizeProfileImage(
  value: LegacyProfileImage | undefined | null
): UserProfileImage | undefined {
  if (!value) return undefined;
  if (value.profileImageKey && value.profileImageURL) {
    return {
      profileImageKey: value.profileImageKey,
      profileImageURL: value.profileImageURL,
    };
  }
  if (value.key && value.url) {
    return { profileImageKey: value.key, profileImageURL: value.url };
  }
  const legacyKey = (value as { profileImageKey?: string }).profileImageKey;
  if (legacyKey?.startsWith('profile-images/') && value.profileImageURL) {
    const filename = legacyKey.slice('profile-images/'.length);
    return {
      profileImageKey: `media/users/${filename}`,
      profileImageURL: value.profileImageURL,
    };
  }
  if (
    legacyKey?.startsWith('media/') &&
    !legacyKey.startsWith('media/users/') &&
    value.profileImageURL &&
    !legacyKey.slice('media/'.length).includes('/')
  ) {
    const filename = legacyKey.slice('media/'.length);
    return {
      profileImageKey: `media/users/${filename}`,
      profileImageURL: value.profileImageURL,
    };
  }
  return undefined;
}

export function toPublicUser(user: UserWithRole): PublicUser {
  const role =
    user.roleId &&
    typeof user.roleId === 'object' &&
    'slug' in user.roleId &&
    (user.roleId as RoleDocument).slug
      ? {
          _id: (user.roleId as RoleDocument)._id,
          name: (user.roleId as RoleDocument).name,
          slug: (user.roleId as RoleDocument).slug,
        }
      : undefined;

  return {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    profileImage: normalizeProfileImage(user.profileImage as LegacyProfileImage | undefined),
    address: user.address,
    roleId:
      typeof user.roleId === 'object' && user.roleId !== null && '_id' in user.roleId
        ? user.roleId._id
        : (user.roleId as UserDocument['roleId']),
    role,
    isTemporaryPassword: user.isTemporaryPassword,
    passwordExpiresAt: user.passwordExpiresAt ?? null,
    passwordChangedAt: user.passwordChangedAt ?? null,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt ?? null,
    createdBy: user.createdBy,
    updatedBy: user.updatedBy,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}