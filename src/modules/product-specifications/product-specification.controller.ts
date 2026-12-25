import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { productSpecificationService } from './product-specification.service.js';
import type {
  CreateProductSpecificationInput,
  UpdateProductSpecificationInput,
} from './product-specification.validation.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

export const productSpecificationAdminController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateProductSpecificationInput;
      const result = await productSpecificationService.create(body, { userId: auditUserId(req) });
      sendSuccess(res, 201, 'Product specification created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await productSpecificationService.list(
        query as Parameters<typeof productSpecificationService.list>[0]
      );
      sendPaginated(
        res,
        'Product specifications retrieved successfully.',
        result.items,
        result.pagination
      );
    } catch (err) {
      next(err);
    }
  },

  async getBySubcategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productSpecificationService.getBySubcategoryId(
        String(req.params.subcategoryId)
      );
      sendSuccess(res, 200, 'Product specification retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productSpecificationService.getById(String(req.params.id));
      sendSuccess(res, 200, 'Product specification retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productSpecificationService.update(
        String(req.params.id),
        req.body as UpdateProductSpecificationInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Product specification updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: 'active' | 'inactive' };
      const result = await productSpecificationService.setStatus(
        String(req.params.id),
        status,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Product specification status updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await productSpecificationService.softDelete(String(req.params.id), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Product specification deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};