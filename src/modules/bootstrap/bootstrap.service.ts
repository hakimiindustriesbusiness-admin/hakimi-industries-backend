import { User } from '../users/user.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { roleService } from '../roles/role.service.js';
import { passwordService } from '../auth/password.service.js';
import type { CreateRoleInput } from '../roles/role.validation.js';
import type { PublicUser } from '../users/user.types.js';
import { toPublicUser } from '../users/user.mapper.js';
import type { PublicRole } from '../roles/role.types.js';

export const bootstrapService = {
  async bootstrap(input: {
    role: CreateRoleInput;
    user: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
    };
  }): Promise<{ role: PublicRole; user: PublicUser }> {
    const existingUsers = await User.countDocuments({}).setOptions({ includeDeleted: true });
    if (existingUsers > 0) {
      throw new AppError(
        'Bootstrap is only allowed on an empty user collection.',
        403,
        'BOOTSTRAP_NOT_ALLOWED'
      );
    }

    const role = await roleService.createRole({
      ...input.role,
      isActive: input.role.isActive ?? true,
    });

    const hash = await passwordService.hash(input.user.password);
    const user = await User.create({
      firstName: input.user.firstName,
      lastName: input.user.lastName,
      email: input.user.email,
      roleId: role._id,
      password: hash,
      isTemporaryPassword: false,
      passwordExpiresAt: null,
      passwordChangedAt: new Date(),
      isActive: true,
    });

    const populated = await User.findById(user._id).populate('roleId');
    return { role, user: toPublicUser(populated!) };
  },
};