import type { Types } from 'mongoose';
import { User, type UserDocument } from '../users/user.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { AUTH_ERROR_CODES } from './auth.constants.js';
import { passwordService } from './password.service.js';
import { tokenService } from './token.service.js';
import { sessionService } from './session.service.js';
import { roleService } from '../roles/role.service.js';
import { TEMP_PASSWORD_EXPIRY_MS } from '../../shared/constants.js';
import { Role } from '../roles/role.model.js';

export interface LoginResult {
  user: UserDocument;
  accessToken: string;
  requiresPasswordChange: boolean;
}

async function loadUserForAuth(email: string): Promise<UserDocument | null> {
  return User.findOne({ email: email.toLowerCase().trim() })
    .select('+password')
    .setOptions({ includeDeleted: true })
    .populate<{ roleId: Types.ObjectId }>('roleId');
}

async function validateUserCanAuthenticate(user: UserDocument): Promise<void> {
  if (user.isDeleted) {
    throw new AppError(
      'Invalid email or password.',
      401,
      AUTH_ERROR_CODES.INVALID_CREDENTIALS
    );
  }
  if (!user.isActive) {
    throw new AppError(
      'Invalid email or password.',
      401,
      AUTH_ERROR_CODES.INVALID_CREDENTIALS
    );
  }
  await roleService.assertLoginRole(user.roleId as Types.ObjectId);
}

async function validateTemporaryPasswordWindow(user: UserDocument): Promise<void> {
  if (!user.isTemporaryPassword) return;
  if (!user.passwordExpiresAt || user.passwordExpiresAt.getTime() <= Date.now()) {
    throw new AppError(
      'Temporary password has expired. Contact your administrator.',
      401,
      AUTH_ERROR_CODES.TEMP_PASSWORD_EXPIRED
    );
  }
}

async function establishSession(user: UserDocument): Promise<{ accessToken: string }> {
  const { tokenId, expiresAt } = sessionService.buildLoginSession();
  await sessionService.createActiveSession(user._id, tokenId, expiresAt);
  const accessToken = await tokenService.signAccessToken(
    user._id.toString(),
    tokenId
  );
  user.lastLoginAt = new Date();
  await user.save();
  return { accessToken };
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResult> {
    const user = await loadUserForAuth(email);
    if (!user) {
      throw new AppError(
        'Invalid email or password.',
        401,
        AUTH_ERROR_CODES.INVALID_CREDENTIALS
      );
    }

    await validateUserCanAuthenticate(user);
    await validateTemporaryPasswordWindow(user);

    const passwordOk = await passwordService.verify(user.password, password);
    if (!passwordOk) {
      throw new AppError(
        'Invalid email or password.',
        401,
        AUTH_ERROR_CODES.INVALID_CREDENTIALS
      );
    }

    const { accessToken } = await establishSession(user);

    return {
      user,
      accessToken,
      requiresPasswordChange: user.isTemporaryPassword,
    };
  },

  async logout(tokenId: string): Promise<void> {
    await sessionService.revokeByTokenId(tokenId, 'logout');
  },

  async firstLoginChangePassword(
    userId: Types.ObjectId,
    currentPassword: string,
    newPassword: string
  ): Promise<{ accessToken: string; user: UserDocument }> {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }

    if (!user.isTemporaryPassword) {
      throw new AppError(
        'Password change is not required.',
        400,
        'AUTH_PASSWORD_CHANGE_NOT_REQUIRED'
      );
    }

    await validateTemporaryPasswordWindow(user);

    const ok = await passwordService.verify(user.password, currentPassword);
    if (!ok) {
      throw new AppError(
        'Invalid current password.',
        401,
        AUTH_ERROR_CODES.INVALID_CREDENTIALS
      );
    }

    user.password = await passwordService.hash(newPassword);
    user.isTemporaryPassword = false;
    user.passwordExpiresAt = null;
    user.passwordChangedAt = new Date();
    await user.save();

    await sessionService.revokeAllActiveForUser(userId, 'password_changed');
    const { accessToken } = await establishSession(user);

    return { accessToken, user };
  },

  async changePassword(
    userId: Types.ObjectId,
    currentPassword: string,
    newPassword: string
  ): Promise<{ accessToken: string; user: UserDocument }> {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }

    if (user.isTemporaryPassword) {
      throw new AppError(
        'Complete first-login password change before using this endpoint.',
        403,
        AUTH_ERROR_CODES.PASSWORD_CHANGE_REQUIRED
      );
    }

    const ok = await passwordService.verify(user.password, currentPassword);
    if (!ok) {
      throw new AppError(
        'Invalid current password.',
        401,
        AUTH_ERROR_CODES.INVALID_CREDENTIALS
      );
    }

    user.password = await passwordService.hash(newPassword);
    user.passwordChangedAt = new Date();
    await user.save();

    await sessionService.revokeAllActiveForUser(userId, 'password_changed');
    const { accessToken } = await establishSession(user);

    return { accessToken, user };
  },

  async getAuthenticatedUser(userId: Types.ObjectId): Promise<UserDocument> {
    const user = await User.findById(userId).populate('roleId');
    if (!user) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }
    return user;
  },

  tempPasswordExpiryFromNow(): Date {
    return new Date(Date.now() + TEMP_PASSWORD_EXPIRY_MS);
  },

  async getRoleSlugForUser(userId: Types.ObjectId): Promise<string | null> {
    const user = await User.findById(userId);
    if (!user) return null;
    const role = await Role.findById(user.roleId).setOptions({ includeDeleted: true });
    return role?.slug ?? null;
  },
};