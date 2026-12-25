import { Router } from 'express';
import { API_PREFIX } from '../shared/constants.js';
import { healthRoutes } from './health.routes.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { userRoutes } from '../modules/users/user.routes.js';
import { roleRoutes } from '../modules/roles/role.routes.js';
import { mediaRoutes } from '../modules/storage/media.routes.js';
import { bootstrapRoutes } from '../modules/bootstrap/bootstrap.routes.js';
import { categoryAdminRoutes } from '../modules/categories/category.admin.routes.js';
import { categoryPublicRoutes } from '../modules/categories/category.public.routes.js';
import { productAdminRoutes } from '../modules/products/product.admin.routes.js';
import { productPublicRoutes } from '../modules/products/product.public.routes.js';
import { productSpecificationAdminRoutes } from '../modules/product-specifications/product-specification.admin.routes.js';
import { productVariantGlobalAdminRoutes } from '../modules/product-variants/product-variant-global.admin.routes.js';
import { productVariantNestedAdminRoutes } from '../modules/product-variants/product-variant.nested.admin.routes.js';

const router = Router();

router.use(API_PREFIX, healthRoutes);
router.use(API_PREFIX, bootstrapRoutes);
router.use(`${API_PREFIX}/auth`, authRoutes);
router.use(`${API_PREFIX}/users`, userRoutes);
router.use(`${API_PREFIX}/roles`, roleRoutes);
router.use(`${API_PREFIX}/media`, mediaRoutes);
router.use(`${API_PREFIX}/admin/categories`, categoryAdminRoutes);
router.use(`${API_PREFIX}/public/categories`, categoryPublicRoutes);
router.use(`${API_PREFIX}/admin/products`, productVariantNestedAdminRoutes);
router.use(`${API_PREFIX}/admin/products`, productAdminRoutes);
router.use(`${API_PREFIX}/admin/product-variants`, productVariantGlobalAdminRoutes);
router.use(`${API_PREFIX}/public/products`, productPublicRoutes);
router.use(`${API_PREFIX}/admin/product-specifications`, productSpecificationAdminRoutes);

export const apiRouter = router;