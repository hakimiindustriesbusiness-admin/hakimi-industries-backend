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
  listProductVariantsQuerySchema,
  productIdParamSchema,
  updateProductVariantSchema,
  variantIdParamSchema,
  variantStatusSchema,
} from './product-variant.validation.js';

export const productVariantNestedAdminRoutes = Router({ mergeParams: false });

productVariantNestedAdminRoutes.use(requireFullSession);

productVariantNestedAdminRoutes.get(
  '/:productId/variant-specifications',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'view'),
  validate(productIdParamSchema, 'params'),
  productVariantAdminController.getVariantSpecifications
);

productVariantNestedAdminRoutes.get(
  '/:productId/variants',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'view'),
  validate(productIdParamSchema, 'params'),
  validate(listProductVariantsQuerySchema, 'query'),
  productVariantAdminController.listByProduct
);

productVariantNestedAdminRoutes.post(
  '/:productId/variants',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'write'),
  validate(productIdParamSchema, 'params'),
  validate(createProductVariantSchema),
  productVariantAdminController.create
);

productVariantNestedAdminRoutes.get(
  '/:productId/variants/:variantId',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'view'),
  validate(variantIdParamSchema, 'params'),
  productVariantAdminController.getOne
);

productVariantNestedAdminRoutes.patch(
  '/:productId/variants/:variantId',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'update'),
  validate(variantIdParamSchema, 'params'),
  validate(updateProductVariantSchema),
  productVariantAdminController.update
);

productVariantNestedAdminRoutes.patch(
  '/:productId/variants/:variantId/status',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'update'),
  validate(variantIdParamSchema, 'params'),
  validate(variantStatusSchema),
  productVariantAdminController.setStatus
);

productVariantNestedAdminRoutes.patch(
  '/:productId/variants/:variantId/default',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'update'),
  validate(variantIdParamSchema, 'params'),
  productVariantAdminController.setDefault
);

productVariantNestedAdminRoutes.delete(
  '/:productId/variants/:variantId',
  requireModulePermission(PRODUCT_VARIANTS_MODULE, 'delete'),
  validate(variantIdParamSchema, 'params'),
  productVariantAdminController.remove
);