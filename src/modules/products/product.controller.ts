import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { productService } from './product.service.js';
import type { CreateProductInput, UpdateProductInput } from './product.validation.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

export const productAdminController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateProductInput;
      const product = await productService.createProduct(body, { userId: auditUserId(req) });
      sendSuccess(res, 201, 'Product created successfully.', product);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await productService.listProductsAdmin(
        query as Parameters<typeof productService.listProductsAdmin>[0]
      );
      sendPaginated(res, 'Products retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productService.getProductById(String(req.params.productId));
      sendSuccess(res, 200, 'Product retrieved successfully.', product);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productService.updateProduct(
        String(req.params.productId),
        req.body as UpdateProductInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Product updated successfully.', product);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: 'active' | 'inactive' };
      const product = await productService.setProductStatus(
        String(req.params.productId),
        status,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Product status updated successfully.', product);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await productService.softDeleteProduct(String(req.params.productId), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Product deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};

export const productPublicController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await productService.listProductsPublic(
        query as Parameters<typeof productService.listProductsPublic>[0]
      );
      sendPaginated(res, 'Products retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async getBySlug(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productService.getPublicProductBySlug(String(req.params.slug));
      sendSuccess(res, 200, 'Product retrieved successfully.', product);
    } catch (err) {
      next(err);
    }
  },
};