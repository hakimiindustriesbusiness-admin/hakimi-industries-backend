import type { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../shared/response/response.js';
import { authService } from './auth.service.js';
import { setAuthCookie, clearAuthCookie } from './auth.cookies.js';
import { issueCsrfToken } from '../../shared/middleware/csrf.middleware.js';
import { toPublicUser } from '../users/user.mapper.js';
import { userService } from '../users/user.service.js';

export const authController = {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body as { email: string; password: string };
      const result = await authService.login(email, password);
      setAuthCookie(res, result.accessToken);
      issueCsrfToken(res);

      sendSuccess(res, 200, 'Login successful.', {
        user: toPublicUser(result.user),
        requiresPasswordChange: result.requiresPasswordChange,
        accessToken: result.accessToken,
      });
    } catch (err) {
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.auth?.tokenId) {
        await authService.logout(req.auth.tokenId);
      }
      clearAuthCookie(res);
      sendSuccess(res, 200, 'Logout successful.', null);
    } catch (err) {
      next(err);
    }
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.getAuthenticatedUser(req.auth!.user._id);
      sendSuccess(res, 200, 'Authenticated user retrieved.', toPublicUser(user));
    } catch (err) {
      next(err);
    }
  },

  async firstLoginChangePassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body as {
        currentPassword: string;
        newPassword: string;
      };
      const result = await authService.firstLoginChangePassword(
        req.auth!.user._id,
        currentPassword,
        newPassword
      );
      setAuthCookie(res, result.accessToken);
      issueCsrfToken(res);
      sendSuccess(res, 200, 'Password changed successfully.', {
        user: userService.documentToPublic(result.user),
      });
    } catch (err) {
      next(err);
    }
  },

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body as {
        currentPassword: string;
        newPassword: string;
      };
      const result = await authService.changePassword(
        req.auth!.user._id,
        currentPassword,
        newPassword
      );
      setAuthCookie(res, result.accessToken);
      issueCsrfToken(res);
      sendSuccess(res, 200, 'Password changed successfully.', {
        user: userService.documentToPublic(result.user),
      });
    } catch (err) {
      next(err);
    }
  },
};