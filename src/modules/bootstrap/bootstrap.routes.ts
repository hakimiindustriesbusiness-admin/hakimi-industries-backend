import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { bootstrapSchema } from './bootstrap.validation.js';
import { bootstrapController } from './bootstrap.controller.js';
import { requireBootstrapEnabled } from './bootstrap.middleware.js';

const router = Router();

router.post('/bootstrap', requireBootstrapEnabled, validate(bootstrapSchema), bootstrapController.run);

export const bootstrapRoutes = router;