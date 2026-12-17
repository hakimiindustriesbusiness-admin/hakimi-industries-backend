import { Router } from 'express';
import { authController } from './auth.controller.js';
import { validate } from '../../shared/middleware/validate.middleware.js';
import {
  changePasswordSchema,
  firstLoginChangePasswordSchema,
  loginSchema,
} from './auth.validation.js';
import { requireFullSession } from './auth.middleware.js';
import { loginRateLimiter } from '../../shared/middleware/rateLimit.middleware.js';

const router = Router();

router.post('/login', loginRateLimiter, validate(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireFullSession, authController.me);
router.post(
  '/first-login/change-password',
  validate(firstLoginChangePasswordSchema),
  authController.firstLoginChangePassword
);
router.post(
  '/change-password',
  requireFullSession,
  validate(changePasswordSchema),
  authController.changePassword
);

export const authRoutes = router;