import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  BUSINESS_CATEGORIES_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { businessCategoryController } from './business-category.controller.js';
import {
  businessCategoryIdParamSchema,
  businessCategoryStatusSchema,
  createBusinessCategorySchema,
  listBusinessCategoriesQuerySchema,
  updateBusinessCategorySchema,
} from './business-category.validation.js';

const router = Router();

router.use(requireFullSession);

router.get(
  '/active',
  requireModulePermission(BUSINESS_CATEGORIES_MODULE, 'view'),
  businessCategoryController.listActive
);

router.post(
  '/',
  requireModulePermission(BUSINESS_CATEGORIES_MODULE, 'write'),
  validate(createBusinessCategorySchema),
  businessCategoryController.create
);

router.get(
  '/',
  requireModulePermission(BUSINESS_CATEGORIES_MODULE, 'view'),
  validate(listBusinessCategoriesQuerySchema, 'query'),
  businessCategoryController.list
);

router.get(
  '/:id',
  requireModulePermission(BUSINESS_CATEGORIES_MODULE, 'view'),
  validate(businessCategoryIdParamSchema, 'params'),
  businessCategoryController.getOne
);

router.put(
  '/:id',
  requireModulePermission(BUSINESS_CATEGORIES_MODULE, 'update'),
  validate(businessCategoryIdParamSchema, 'params'),
  validate(updateBusinessCategorySchema),
  businessCategoryController.update
);

router.patch(
  '/:id/status',
  requireModulePermission(BUSINESS_CATEGORIES_MODULE, 'update'),
  validate(businessCategoryIdParamSchema, 'params'),
  validate(businessCategoryStatusSchema),
  businessCategoryController.setStatus
);

router.delete(
  '/:id',
  requireModulePermission(BUSINESS_CATEGORIES_MODULE, 'delete'),
  validate(businessCategoryIdParamSchema, 'params'),
  businessCategoryController.remove
);

export const businessCategoryRoutes = router;