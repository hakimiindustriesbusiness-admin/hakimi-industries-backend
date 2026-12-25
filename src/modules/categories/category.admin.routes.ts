import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  CATEGORY_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { categoryAdminController } from './category.controller.js';
import {
  categoryIdParamSchema,
  categoryStatusSchema,
  createCategorySchema,
  listCategoriesQuerySchema,
  updateCategorySchema,
} from './category.validation.js';

const router = Router();

router.use(requireFullSession);

router.post(
  '/',
  requireModulePermission(CATEGORY_MODULE, 'write'),
  validate(createCategorySchema),
  categoryAdminController.create
);
router.get(
  '/',
  requireModulePermission(CATEGORY_MODULE, 'view'),
  validate(listCategoriesQuerySchema, 'query'),
  categoryAdminController.list
);
router.get(
  '/:categoryId',
  requireModulePermission(CATEGORY_MODULE, 'view'),
  validate(categoryIdParamSchema, 'params'),
  categoryAdminController.getOne
);
router.patch(
  '/:categoryId',
  requireModulePermission(CATEGORY_MODULE, 'update'),
  validate(categoryIdParamSchema, 'params'),
  validate(updateCategorySchema),
  categoryAdminController.update
);
router.patch(
  '/:categoryId/status',
  requireModulePermission(CATEGORY_MODULE, 'update'),
  validate(categoryIdParamSchema, 'params'),
  validate(categoryStatusSchema),
  categoryAdminController.setStatus
);
router.delete(
  '/:categoryId',
  requireModulePermission(CATEGORY_MODULE, 'delete'),
  validate(categoryIdParamSchema, 'params'),
  categoryAdminController.remove
);

export const categoryAdminRoutes = router;