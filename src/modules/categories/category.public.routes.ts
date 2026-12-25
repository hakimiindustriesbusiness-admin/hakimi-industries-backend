import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { categoryPublicController } from './category.controller.js';
import { categorySlugParamSchema } from './category.validation.js';

const router = Router();

router.get('/', categoryPublicController.tree);
router.get(
  '/:slug',
  validate(categorySlugParamSchema, 'params'),
  categoryPublicController.getBySlug
);

export const categoryPublicRoutes = router;