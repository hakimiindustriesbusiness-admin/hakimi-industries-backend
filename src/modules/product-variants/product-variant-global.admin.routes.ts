import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  PRODUCT_VARIANTS_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { productVariantAdminController } from './product-variant.controller.js';
import {
  createProductVariantSchema,
  listGlobalProductVariantsQuerySchema,
  listVariantProductsQuerySchema,
} from './product-variant.validation.js';

const router = Router();

router.use(requireFullSession);

router.get(
  '/products',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'view'),
  validate(listVariantProductsQuerySchema, 'query'),
  productVariantAdminController.listProducts
);

router.get(
  '/',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'view'),
  validate(listGlobalProductVariantsQuerySchema, 'query'),
  productVariantAdminController.listGlobal
);

router.post(
  '/',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'write'),
  validate(createProductVariantSchema),
  productVariantAdminController.createGlobal
);

export const productVariantGlobalAdminRoutes = router;