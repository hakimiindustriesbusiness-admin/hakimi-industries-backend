import type { NextFunction, Request, Response } from 'express';
import type { Types } from 'mongoose';
import { readAccessToken } from './auth.token.extract.js';
import { AppError } from '../../shared/errors/AppError.js';
import { AUTH_ERROR_CODES } from './auth.constants.js';
import { tokenService } from './token.service.js';
import { sessionService } from './session.service.js';
import { User, type UserDocument } from '../users/user.model.js';
import { Role } from '../roles/role.model.js';
import { adminRoleSlugs } from '../../config/env.js';

export interface AuthContext {
  user: UserDocument;
  tokenId: string;
  roleSlug: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = readAccessToken(req);
    if (!token) {
      throw new AppError(
        'Authentication required. Use HttpOnly auth cookie or Authorization: Bearer <token>.',
        401,
        AUTH_ERROR_CODES.UNAUTHORIZED
      );
    }

    const { sub, jti } = await tokenService.verifyAccessToken(token);

    try {
      await sessionService.assertActiveSession(jti);
    } catch (err) {
      if (err instanceof Error) {
        if (err.message === 'SESSION_EXPIRED') {
          throw new AppError('Session expired.', 401, AUTH_ERROR_CODES.SESSION_EXPIRED);
        }
      }
      throw new AppError('Session invalid.', 401, AUTH_ERROR_CODES.SESSION_INVALID);
    }

    const user = await User.findById(sub);
    if (!user || user.isDeleted || !user.isActive) {
      throw new AppError('Authentication required.', 401, AUTH_ERROR_CODES.UNAUTHORIZED);
    }

    const role = await Role.findById(user.roleId).setOptions({ includeDeleted: true });
    if (!role || role.isDeleted || !role.isActive) {
      throw new AppError('Authentication required.', 401, AUTH_ERROR_CODES.UNAUTHORIZED);
    }

    req.auth = {
      user,
      tokenId: jti,
      roleSlug: role.slug,
    };
    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    next(new AppError('Authentication required.', 401, AUTH_ERROR_CODES.UNAUTHORIZED));
  }
}

export function requireFullSession(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.auth) {
    next(new AppError('Authentication required.', 401, AUTH_ERROR_CODES.UNAUTHORIZED));
    return;
  }
  if (req.auth.user.isTemporaryPassword) {
    next(
      new AppError(
        'Password change required before accessing this resource.',
        403,
        AUTH_ERROR_CODES.PASSWORD_CHANGE_REQUIRED
      )
    );
    return;
  }
  next();
}

export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.auth) {
    next(new AppError('Authentication required.', 401, AUTH_ERROR_CODES.UNAUTHORIZED));
    return;
  }
  if (!adminRoleSlugs.includes(req.auth.roleSlug.toLowerCase())) {
    next(new AppError('Forbidden.', 403, AUTH_ERROR_CODES.FORBIDDEN));
    return;
  }
  next();
}

export function getActorId(req: Request): Types.ObjectId | undefined {
  return req.auth?.user._id;
}