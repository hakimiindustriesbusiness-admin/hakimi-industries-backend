import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  PRODUCT_SPECIFICATIONS_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { productSpecificationAdminController } from './product-specification.controller.js';
import {
  createProductSpecificationSchema,
  listProductSpecificationsQuerySchema,
  productSpecificationIdParamSchema,
  productSpecificationStatusSchema,
  productSpecificationSubcategoryParamSchema,
  updateProductSpecificationSchema,
} from './product-specification.validation.js';

const router = Router();

router.use(requireFullSession);

router.post(
  '/',
  requireModulePermission(PRODUCT_SPECIFICATIONS_MODULE, 'write'),
  validate(createProductSpecificationSchema),
  productSpecificationAdminController.create
);
router.get(
  '/',
  requireModulePermission(PRODUCT_SPECIFICATIONS_MODULE, 'view'),
  validate(listProductSpecificationsQuerySchema, 'query'),
  productSpecificationAdminController.list
);
router.get(
  '/subcategory/:subcategoryId',
  requireModulePermission(PRODUCT_SPECIFICATIONS_MODULE, 'view'),
  validate(productSpecificationSubcategoryParamSchema, 'params'),
  productSpecificationAdminController.getBySubcategory
);
router.get(
  '/:id',
  requireModulePermission(PRODUCT_SPECIFICATIONS_MODULE, 'view'),
  validate(productSpecificationIdParamSchema, 'params'),
  productSpecificationAdminController.getOne
);
const updateByIdHandlers = [
  requireModulePermission(PRODUCT_SPECIFICATIONS_MODULE, 'update'),
  validate(productSpecificationIdParamSchema, 'params'),
  validate(updateProductSpecificationSchema),
  productSpecificationAdminController.update,
] as const;

router.patch('/:id', ...updateByIdHandlers);
router.put('/:id', ...updateByIdHandlers);
router.patch(
  '/:id/status',
  requireModulePermission(PRODUCT_SPECIFICATIONS_MODULE, 'update'),
  validate(productSpecificationIdParamSchema, 'params'),
  validate(productSpecificationStatusSchema),
  productSpecificationAdminController.setStatus
);
router.delete(
  '/:id',
  requireModulePermission(PRODUCT_SPECIFICATIONS_MODULE, 'delete'),
  validate(productSpecificationIdParamSchema, 'params'),
  productSpecificationAdminController.remove
);

export const productSpecificationAdminRoutes = router;