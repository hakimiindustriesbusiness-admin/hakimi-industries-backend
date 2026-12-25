import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { productVariantService } from './product-variant.service.js';
import type {
  CreateProductVariantInput,
  UpdateProductVariantInput,
} from './product-variant.validation.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

export const productVariantAdminController = {
  async listProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await productVariantService.listProductsForVariants(
        query as Parameters<typeof productVariantService.listProductsForVariants>[0]
      );
      sendPaginated(res, 'Products retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async listGlobal(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await productVariantService.listGlobal(
        query as Parameters<typeof productVariantService.listGlobal>[0]
      );
      sendPaginated(
        res,
        'Product variants retrieved successfully.',
        result.items,
        result.pagination
      );
    } catch (err) {
      next(err);
    }
  },

  async getVariantSpecifications(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productVariantService.getVariantSpecifications(
        String(req.params.productId)
      );
      sendSuccess(res, 200, 'Variant specifications retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async listByProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await productVariantService.listByProduct(
        String(req.params.productId),
        query as Parameters<typeof productVariantService.listByProduct>[1]
      );
      sendPaginated(
        res,
        'Product variants retrieved successfully.',
        result.items,
        result.pagination
      );
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productVariantService.getOne(
        String(req.params.productId),
        String(req.params.variantId)
      );
      sendSuccess(res, 200, 'Product variant retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateProductVariantInput;
      const result = await productVariantService.create(
        body,
        { userId: auditUserId(req) },
        { urlProductId: String(req.params.productId) }
      );
      sendSuccess(res, 201, 'Product variant created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async createGlobal(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productVariantService.create(req.body as CreateProductVariantInput, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 201, 'Product variant created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productVariantService.update(
        String(req.params.productId),
        String(req.params.variantId),
        req.body as UpdateProductVariantInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Product variant updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: 'active' | 'inactive' };
      const result = await productVariantService.setStatus(
        String(req.params.productId),
        String(req.params.variantId),
        status,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Product variant status updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setDefault(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await productVariantService.setDefault(
        String(req.params.productId),
        String(req.params.variantId),
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Default product variant updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await productVariantService.softDelete(
        String(req.params.productId),
        String(req.params.variantId),
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Product variant deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};