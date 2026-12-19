import type { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../shared/response/response.js';
import { roleService } from './role.service.js';
import type { CreateRoleInput, UpdateRoleInput } from './role.validation.js';

export const roleController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as { isActive?: boolean };
      const items = await roleService.listRoles(query);
      sendSuccess(res, 200, 'Roles retrieved successfully.', items);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const role = await roleService.getRoleById(String(req.params.roleId));
      sendSuccess(res, 200, 'Role retrieved successfully.', role);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const role = await roleService.createRole(req.body as CreateRoleInput);
      sendSuccess(res, 201, 'Role created successfully.', role);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const role = await roleService.updateRole(
        String(req.params.roleId),
        req.body as UpdateRoleInput
      );
      sendSuccess(res, 200, 'Role updated successfully.', role);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await roleService.deleteRole(String(req.params.roleId));
      sendSuccess(res, 200, 'Role deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};