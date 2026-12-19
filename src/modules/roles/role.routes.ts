import { Router } from 'express';
import { roleController } from './role.controller.js';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireAdmin, requireFullSession } from '../auth/auth.middleware.js';
import {
  createRoleSchema,
  listRolesQuerySchema,
  roleIdParamSchema,
  updateRoleSchema,
} from './role.validation.js';

const router = Router();

router.use(requireFullSession, requireAdmin);

router.get('/', validate(listRolesQuerySchema, 'query'), roleController.list);
router.post('/', validate(createRoleSchema), roleController.create);
router.get(
  '/:roleId',
  validate(roleIdParamSchema, 'params'),
  roleController.getOne
);
router.patch(
  '/:roleId',
  validate(roleIdParamSchema, 'params'),
  validate(updateRoleSchema),
  roleController.update
);
router.delete(
  '/:roleId',
  validate(roleIdParamSchema, 'params'),
  roleController.remove
);

export const roleRoutes = router;