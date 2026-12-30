import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  BUSINESS_CONTACTS_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { businessContactController } from './business-contact.controller.js';
import {
  businessContactIdParamSchema,
  businessContactStatusSchema,
  createBusinessContactSchema,
  listActiveBusinessContactsQuerySchema,
  listBusinessContactsQuerySchema,
  updateBusinessContactSchema,
} from './business-contact.validation.js';

const router = Router();

router.use(requireFullSession);

router.get(
  '/active',
  requireModulePermission(BUSINESS_CONTACTS_MODULE, 'view'),
  validate(listActiveBusinessContactsQuerySchema, 'query'),
  businessContactController.listActive
);

router.post(
  '/',
  requireModulePermission(BUSINESS_CONTACTS_MODULE, 'write'),
  validate(createBusinessContactSchema),
  businessContactController.create
);

router.get(
  '/',
  requireModulePermission(BUSINESS_CONTACTS_MODULE, 'view'),
  validate(listBusinessContactsQuerySchema, 'query'),
  businessContactController.list
);

router.get(
  '/:id',
  requireModulePermission(BUSINESS_CONTACTS_MODULE, 'view'),
  validate(businessContactIdParamSchema, 'params'),
  businessContactController.getOne
);

router.put(
  '/:id',
  requireModulePermission(BUSINESS_CONTACTS_MODULE, 'update'),
  validate(businessContactIdParamSchema, 'params'),
  validate(updateBusinessContactSchema),
  businessContactController.update
);

router.patch(
  '/:id/status',
  requireModulePermission(BUSINESS_CONTACTS_MODULE, 'update'),
  validate(businessContactIdParamSchema, 'params'),
  validate(businessContactStatusSchema),
  businessContactController.setStatus
);

router.delete(
  '/:id',
  requireModulePermission(BUSINESS_CONTACTS_MODULE, 'delete'),
  validate(businessContactIdParamSchema, 'params'),
  businessContactController.remove
);

export const businessContactRoutes = router;