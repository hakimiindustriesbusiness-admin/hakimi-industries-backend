import { Router } from 'express';
import { userController } from './user.controller.js';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireAdmin, requireFullSession } from '../auth/auth.middleware.js';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userIdParamSchema,
  userStatusSchema,
} from './user.validation.js';
import { resendCredentialsRateLimiter } from '../../shared/middleware/rateLimit.middleware.js';

const router = Router();

router.use(requireFullSession, requireAdmin);

router.post('/', validate(createUserSchema), userController.create);
router.get('/', validate(listUsersQuerySchema, 'query'), userController.list);
router.get(
  '/:userId',
  validate(userIdParamSchema, 'params'),
  userController.getOne
);
router.patch(
  '/:userId',
  validate(userIdParamSchema, 'params'),
  validate(updateUserSchema),
  userController.update
);
router.patch(
  '/:userId/status',
  validate(userIdParamSchema, 'params'),
  validate(userStatusSchema),
  userController.setStatus
);
router.post(
  '/:userId/resend-credentials',
  resendCredentialsRateLimiter,
  validate(userIdParamSchema, 'params'),
  userController.resendCredentials
);
router.delete(
  '/:userId',
  validate(userIdParamSchema, 'params'),
  userController.remove
);

export const userRoutes = router;