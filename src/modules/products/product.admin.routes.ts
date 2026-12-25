import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  PRODUCT_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { productAdminController } from './product.controller.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  productStatusSchema,
  updateProductSchema,
} from './product.validation.js';

const router = Router();

router.use(requireFullSession);

router.post(
  '/',
  requireModulePermission(PRODUCT_MODULE, 'write'),
  validate(createProductSchema),
  productAdminController.create
);
router.get(
  '/',
  requireModulePermission(PRODUCT_MODULE, 'view'),
  validate(listProductsQuerySchema, 'query'),
  productAdminController.list
);
router.get(
  '/:productId',
  requireModulePermission(PRODUCT_MODULE, 'view'),
  validate(productIdParamSchema, 'params'),
  productAdminController.getOne
);
router.patch(
  '/:productId',
  requireModulePermission(PRODUCT_MODULE, 'update'),
  validate(productIdParamSchema, 'params'),
  validate(updateProductSchema),
  productAdminController.update
);
router.patch(
  '/:productId/status',
  requireModulePermission(PRODUCT_MODULE, 'update'),
  validate(productIdParamSchema, 'params'),
  validate(productStatusSchema),
  productAdminController.setStatus
);
router.delete(
  '/:productId',
  requireModulePermission(PRODUCT_MODULE, 'delete'),
  validate(productIdParamSchema, 'params'),
  productAdminController.remove
);

export const productAdminRoutes = router;