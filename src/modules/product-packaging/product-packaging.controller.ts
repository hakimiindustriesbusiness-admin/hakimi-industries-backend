import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { productPackagingService } from './product-packaging.service.js';
import type {
  CreateProductPackagingInput,
  UpdateProductPackagingInput,
} from './product-packaging.validation.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

export const productPackagingAdminController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productPackagingService.create(req.body as CreateProductPackagingInput, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 201, 'Product packaging created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await productPackagingService.list(
        query as Parameters<typeof productPackagingService.list>[0]
      );
      sendPaginated(res, 'Product packaging retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async listActiveForAdmin(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await productPackagingService.listActiveForAdmin();
      sendSuccess(res, 200, 'Active packaging options for admin retrieved successfully.', items);
    } catch (err) {
      next(err);
    }
  },

  async listForClient(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await productPackagingService.listForClient();
      sendSuccess(res, 200, 'Client packaging options retrieved successfully.', items);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productPackagingService.getById(String(req.params.id));
      sendSuccess(res, 200, 'Product packaging retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productPackagingService.update(
        String(req.params.id),
        req.body as UpdateProductPackagingInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Product packaging updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: 'active' | 'inactive' };
      const result = await productPackagingService.setStatus(String(req.params.id), status, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Product packaging status updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setShowOnClient(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { showOnClient } = req.body as { showOnClient: boolean };
      const result = await productPackagingService.setShowOnClient(
        String(req.params.id),
        showOnClient,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Client visibility updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await productPackagingService.softDelete(String(req.params.id), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Product packaging deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};