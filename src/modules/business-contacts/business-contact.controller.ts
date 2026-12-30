import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { businessContactService } from './business-contact.service.js';
import type {
  CreateBusinessContactInput,
  UpdateBusinessContactInput,
} from './business-contact.validation.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

export const businessContactController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await businessContactService.create(req.body as CreateBusinessContactInput, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 201, 'Business contact created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await businessContactService.list(
        query as Parameters<typeof businessContactService.list>[0]
      );
      sendPaginated(res, 'Business contacts retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async listActive(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as { businessCategoryId?: string };
      const items = await businessContactService.listActive(query);
      sendSuccess(res, 200, 'Active business contacts retrieved successfully.', items);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await businessContactService.getById(String(req.params.id));
      sendSuccess(res, 200, 'Business contact retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await businessContactService.update(
        String(req.params.id),
        req.body as UpdateBusinessContactInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Business contact updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: 'active' | 'inactive' };
      const result = await businessContactService.setStatus(String(req.params.id), status, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Business contact status updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await businessContactService.softDelete(String(req.params.id), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Business contact deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};