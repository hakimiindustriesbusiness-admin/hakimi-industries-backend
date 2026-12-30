import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { businessCategoryService } from './business-category.service.js';
import type {
  CreateBusinessCategoryInput,
  UpdateBusinessCategoryInput,
} from './business-category.validation.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

export const businessCategoryController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await businessCategoryService.create(
        req.body as CreateBusinessCategoryInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 201, 'Business category created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await businessCategoryService.list(
        query as Parameters<typeof businessCategoryService.list>[0]
      );
      sendPaginated(res, 'Business categories retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async listActive(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await businessCategoryService.listActive();
      sendSuccess(res, 200, 'Active business categories retrieved successfully.', items);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await businessCategoryService.getById(String(req.params.id));
      sendSuccess(res, 200, 'Business category retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await businessCategoryService.update(
        String(req.params.id),
        req.body as UpdateBusinessCategoryInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Business category updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: 'active' | 'inactive' };
      const result = await businessCategoryService.setStatus(String(req.params.id), status, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Business category status updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await businessCategoryService.softDelete(String(req.params.id), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Business category deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};