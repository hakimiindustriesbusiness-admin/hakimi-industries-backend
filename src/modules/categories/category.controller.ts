import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { categoryService } from './category.service.js';
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from './category.validation.js';

export const categoryAdminController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateCategoryInput;
      const category = await categoryService.createCategory(body);
      sendSuccess(res, 201, 'Category created successfully.', category);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await categoryService.listCategoriesAdmin(query as Parameters<
        typeof categoryService.listCategoriesAdmin
      >[0]);

      if ('tree' in result) {
        sendSuccess(res, 200, 'Category tree retrieved successfully.', result.tree);
        return;
      }

      sendPaginated(
        res,
        'Categories retrieved successfully.',
        result.items,
        result.pagination
      );
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.getCategoryById(String(req.params.categoryId));
      sendSuccess(res, 200, 'Category retrieved successfully.', category);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.updateCategory(
        String(req.params.categoryId),
        req.body as UpdateCategoryInput
      );
      sendSuccess(res, 200, 'Category updated successfully.', category);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { isActive } = req.body as { isActive: boolean };
      const category = await categoryService.setCategoryStatus(
        String(req.params.categoryId),
        isActive
      );
      sendSuccess(res, 200, 'Category status updated successfully.', category);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await categoryService.softDeleteCategory(String(req.params.categoryId));
      sendSuccess(res, 200, 'Category deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};

export const categoryPublicController = {
  async tree(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const tree = await categoryService.getPublicCategoryTree();
      sendSuccess(res, 200, 'Categories retrieved successfully.', tree);
    } catch (err) {
      next(err);
    }
  },

  async getBySlug(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.getPublicCategoryBySlug(String(req.params.slug));
      sendSuccess(res, 200, 'Category retrieved successfully.', category);
    } catch (err) {
      next(err);
    }
  },
};