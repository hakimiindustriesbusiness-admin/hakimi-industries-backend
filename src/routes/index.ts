import { Router } from 'express';
import { API_PREFIX } from '../shared/constants.js';
import { healthRoutes } from './health.routes.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { userRoutes } from '../modules/users/user.routes.js';
import { roleRoutes } from '../modules/roles/role.routes.js';
import { mediaRoutes } from '../modules/storage/media.routes.js';
import { bootstrapRoutes } from '../modules/bootstrap/bootstrap.routes.js';

const router = Router();

router.use(API_PREFIX, healthRoutes);
router.use(API_PREFIX, bootstrapRoutes);
router.use(`${API_PREFIX}/auth`, authRoutes);
router.use(`${API_PREFIX}/users`, userRoutes);
router.use(`${API_PREFIX}/roles`, roleRoutes);
router.use(`${API_PREFIX}/media`, mediaRoutes);

export const apiRouter = router;