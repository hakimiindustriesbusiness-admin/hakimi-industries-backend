import type { Types } from 'mongoose';
import { User, type UserDocument } from './user.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { USER_ERROR_CODES } from './user.constants.js';
import { roleService } from '../roles/role.service.js';
import { passwordService } from '../auth/password.service.js';
import { authService } from '../auth/auth.service.js';
import { sessionService } from '../auth/session.service.js';
import { emailService } from '../../email/email.service.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { toPublicUser } from './user.mapper.js';
import type { PublicUser } from './user.types.js';

export interface CreateUserInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  roleId: string;
  profileImage?: { profileImageKey: string; profileImageURL: string };
  address?: {
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
  };
}

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  roleId?: string;
  profileImage?: { profileImageKey: string; profileImageURL: string };
  address?: CreateUserInput['address'];
}

export const userService = {
  async createUser(
    input: CreateUserInput,
    createdBy?: Types.ObjectId
  ): Promise<PublicUser> {
    const email = input.email.toLowerCase().trim();
    const existing = await User.findOne({ email }).setOptions({
      includeDeleted: true,
    });
    if (existing) {
      throw new AppError(
        'A user with this email already exists.',
        409,
        USER_ERROR_CODES.DUPLICATE_EMAIL
      );
    }

    const roleObjectId = assertValidObjectId(input.roleId, 'roleId');
    await roleService.assertAssignableRole(roleObjectId);

    const temporaryPassword = passwordService.generateTemporaryPassword();
    const passwordHash = await passwordService.hash(temporaryPassword);
    const passwordExpiresAt = authService.tempPasswordExpiryFromNow();

    const user = await User.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email,
      phone: input.phone,
      roleId: roleObjectId,
      password: passwordHash,
      profileImage: input.profileImage,
      address: input.address,
      isTemporaryPassword: true,
      passwordExpiresAt,
      createdBy: createdBy,
    });

    try {
      await emailService.sendWelcomeWithCredentials({
        firstName: user.firstName,
        email: user.email,
        temporaryPassword,
      });
    } catch {
      await User.deleteOne({ _id: user._id });
      throw new AppError(
        'User could not be created because credential email delivery failed.',
        503,
        USER_ERROR_CODES.EMAIL_DELIVERY_FAILED
      );
    }

    const populated = await User.findById(user._id).populate('roleId');
    return toPublicUser(populated!);
  },

  async listUsers(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    isActive?: boolean;
  }): Promise<{ items: PublicUser[]; pagination: PaginationMeta }> {
    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    if (query.search) {
      const term = escapeRegexLiteral(query.search.trim());
      if (term.length > 0) {
        filter.$or = [
          { firstName: { $regex: term, $options: 'i' } },
          { lastName: { $regex: term, $options: 'i' } },
          { email: { $regex: term, $options: 'i' } },
        ];
      }
    }

    const [totalItems, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .populate('roleId')
        .sort({ firstName: 1, lastName: 1, email: 1, _id: 1 })
        .skip(skip)
        .limit(perPage),
    ]);

    return {
      items: users.map(toPublicUser),
      pagination: buildPaginationMeta(totalItems, page, perPage),
    };
  },

  async getUserById(userId: string): Promise<PublicUser> {
    const id = assertValidObjectId(userId, 'userId');
    const user = await User.findById(id).populate('roleId');
    if (!user) {
      throw new AppError('User not found.', 404, USER_ERROR_CODES.NOT_FOUND);
    }
    return toPublicUser(user);
  },

  async updateUser(
    userId: string,
    input: UpdateUserInput,
    updatedBy?: Types.ObjectId
  ): Promise<PublicUser> {
    const id = assertValidObjectId(userId, 'userId');
    const user = await User.findById(id);
    if (!user) {
      throw new AppError('User not found.', 404, USER_ERROR_CODES.NOT_FOUND);
    }

    let revokeSessions = false;

    if (input.firstName !== undefined) user.firstName = input.firstName;
    if (input.lastName !== undefined) user.lastName = input.lastName;
    if (input.phone !== undefined) user.phone = input.phone;
    if (input.profileImage !== undefined) user.profileImage = input.profileImage;
    if (input.address !== undefined) user.address = input.address;

    if (input.email !== undefined) {
      const email = input.email.toLowerCase().trim();
      if (email !== user.email) {
        const existing = await User.findOne({ email }).setOptions({
          includeDeleted: true,
        });
        if (existing && !existing._id.equals(user._id)) {
          throw new AppError(
            'A user with this email already exists.',
            409,
            USER_ERROR_CODES.DUPLICATE_EMAIL
          );
        }
        user.email = email;
        revokeSessions = true;
      }
    }

    if (input.roleId !== undefined) {
      const roleObjectId = assertValidObjectId(input.roleId, 'roleId');
      const currentRoleId =
        typeof user.roleId === 'object' && user.roleId !== null && '_id' in user.roleId
          ? user.roleId._id
          : user.roleId;
      if (!currentRoleId.equals(roleObjectId)) {
        await roleService.assertAssignableRole(roleObjectId);
        user.roleId = roleObjectId;
        revokeSessions = true;
      }
    }

    if (updatedBy) user.updatedBy = updatedBy;

    await user.save();

    if (revokeSessions) {
      await sessionService.revokeAllActiveForUser(id, 'account_access_changed');
    }
    const populated = await User.findById(user._id).populate('roleId');
    return toPublicUser(populated!);
  },

  async setUserStatus(
    userId: string,
    isActive: boolean,
    updatedBy?: Types.ObjectId
  ): Promise<PublicUser> {
    const id = assertValidObjectId(userId, 'userId');
    const user = await User.findById(id);
    if (!user) {
      throw new AppError('User not found.', 404, USER_ERROR_CODES.NOT_FOUND);
    }
    user.isActive = isActive;
    if (updatedBy) user.updatedBy = updatedBy;
    await user.save();

    if (!isActive) {
      await sessionService.revokeAllActiveForUser(id, 'user_deactivated');
    }

    const populated = await User.findById(user._id).populate('roleId');
    return toPublicUser(populated!);
  },

  async softDeleteUser(
    userId: string,
    updatedBy?: Types.ObjectId
  ): Promise<void> {
    const id = assertValidObjectId(userId, 'userId');
    const user = await User.findById(id);
    if (!user) {
      throw new AppError('User not found.', 404, USER_ERROR_CODES.NOT_FOUND);
    }
    user.isDeleted = true;
    user.isActive = false;
    if (updatedBy) user.updatedBy = updatedBy;
    await user.save();
    await sessionService.revokeAllActiveForUser(id, 'user_deleted');
  },

  async resendCredentials(
    userId: string,
    updatedBy?: Types.ObjectId
  ): Promise<PublicUser> {
    const id = assertValidObjectId(userId, 'userId');
    const user = await User.findById(id).select('+password');
    if (!user) {
      throw new AppError('User not found.', 404, USER_ERROR_CODES.NOT_FOUND);
    }

    if (user.isDeleted) {
      throw new AppError('User not found.', 404, USER_ERROR_CODES.NOT_FOUND);
    }

    const previous = {
      password: user.password,
      isTemporaryPassword: user.isTemporaryPassword,
      passwordExpiresAt: user.passwordExpiresAt ?? null,
      passwordChangedAt: user.passwordChangedAt ?? null,
    };

    const temporaryPassword = passwordService.generateTemporaryPassword();
    user.password = await passwordService.hash(temporaryPassword);
    user.isTemporaryPassword = true;
    user.passwordExpiresAt = authService.tempPasswordExpiryFromNow();
    user.passwordChangedAt = null;
    if (updatedBy) user.updatedBy = updatedBy;
    await user.save();
    await sessionService.revokeAllActiveForUser(id, 'credentials_regenerated');

    try {
      await emailService.sendWelcomeWithCredentials({
        firstName: user.firstName,
        email: user.email,
        temporaryPassword,
      });
    } catch {
      user.password = previous.password;
      user.isTemporaryPassword = previous.isTemporaryPassword;
      user.passwordExpiresAt = previous.passwordExpiresAt;
      user.passwordChangedAt = previous.passwordChangedAt;
      await user.save();
      throw new AppError(
        'Temporary credentials could not be delivered by email. The previous password remains unchanged; try resend again after configuring email.',
        503,
        USER_ERROR_CODES.EMAIL_DELIVERY_FAILED
      );
    }

    const populated = await User.findById(user._id).populate('roleId');
    return toPublicUser(populated!);
  },

  documentToPublic(user: UserDocument): PublicUser {
    return toPublicUser(user);
  },
};