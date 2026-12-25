import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { productPublicController } from './product.controller.js';
import { listProductsQuerySchema, productSlugParamSchema } from './product.validation.js';

const router = Router();

router.get('/', validate(listProductsQuerySchema, 'query'), productPublicController.list);
router.get(
  '/:slug',
  validate(productSlugParamSchema, 'params'),
  productPublicController.getBySlug
);

export const productPublicRoutes = router;