import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  PRODUCT_PACKAGING_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { productPackagingAdminController } from './product-packaging.controller.js';
import {
  createProductPackagingSchema,
  listProductPackagingQuerySchema,
  packagingIdParamSchema,
  packagingShowOnClientSchema,
  packagingStatusSchema,
  updateProductPackagingSchema,
} from './product-packaging.validation.js';

const router = Router();

router.use(requireFullSession);

router.get(
  '/active',
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'view'),
  productPackagingAdminController.listActiveForAdmin
);

router.get(
  '/client',
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'view'),
  productPackagingAdminController.listForClient
);

router.post(
  '/',
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'write'),
  validate(createProductPackagingSchema),
  productPackagingAdminController.create
);

router.get(
  '/',
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'view'),
  validate(listProductPackagingQuerySchema, 'query'),
  productPackagingAdminController.list
);

router.get(
  '/:id',
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'view'),
  validate(packagingIdParamSchema, 'params'),
  productPackagingAdminController.getOne
);

const updateHandlers = [
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'update'),
  validate(packagingIdParamSchema, 'params'),
  validate(updateProductPackagingSchema),
  productPackagingAdminController.update,
] as const;

router.put('/:id', ...updateHandlers);
router.patch('/:id', ...updateHandlers);

router.patch(
  '/:id/status',
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'update'),
  validate(packagingIdParamSchema, 'params'),
  validate(packagingStatusSchema),
  productPackagingAdminController.setStatus
);

router.patch(
  '/:id/show-on-client',
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'update'),
  validate(packagingIdParamSchema, 'params'),
  validate(packagingShowOnClientSchema),
  productPackagingAdminController.setShowOnClient
);

router.delete(
  '/:id',
  requireModulePermission(PRODUCT_PACKAGING_MODULE, 'delete'),
  validate(packagingIdParamSchema, 'params'),
  productPackagingAdminController.remove
);

export const productPackagingAdminRoutes = router;