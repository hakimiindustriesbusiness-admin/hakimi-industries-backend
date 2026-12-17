import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { userService } from './user.service.js';
import { getActorId } from '../auth/auth.middleware.js';

export const userController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.createUser(req.body, getActorId(req));
      sendSuccess(res, 201, 'User created successfully.', user);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await userService.listUsers(
        (req.parsedQuery ?? req.query) as {
          page?: unknown;
          perPage?: unknown;
          search?: string;
          isActive?: boolean;
        }
      );
      sendPaginated(res, 'Users retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.getUserById(String(req.params.userId));
      sendSuccess(res, 200, 'User retrieved successfully.', user);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.updateUser(
        String(req.params.userId),
        req.body,
        getActorId(req)
      );
      sendSuccess(res, 200, 'User updated successfully.', user);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { isActive } = req.body as { isActive: boolean };
      const user = await userService.setUserStatus(
        String(req.params.userId),
        isActive,
        getActorId(req)
      );
      sendSuccess(res, 200, 'User status updated successfully.', user);
    } catch (err) {
      next(err);
    }
  },

  async resendCredentials(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const user = await userService.resendCredentials(
        String(req.params.userId),
        getActorId(req)
      );
      sendSuccess(res, 200, 'Temporary credentials sent successfully.', user);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await userService.softDeleteUser(String(req.params.userId), getActorId(req));
      sendSuccess(res, 200, 'User deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};