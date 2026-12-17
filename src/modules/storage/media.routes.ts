import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireAdmin, requireFullSession } from '../auth/auth.middleware.js';
import { mediaController } from './media.controller.js';
import { handleMediaUpload } from './media.multer.js';
import { deleteMediaSchema } from './media.validation.js';

const router = Router();

router.use(requireFullSession, requireAdmin);

router.post('/upload', handleMediaUpload, mediaController.upload);
router.delete('/', validate(deleteMediaSchema), mediaController.remove);

export const mediaRoutes = router;