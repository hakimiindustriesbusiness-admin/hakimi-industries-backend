import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  COMPANY_CONTENTS_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { companyContentController } from './company-content.controller.js';
import {
  companyContentDefaultSchema,
  companyContentIdParamSchema,
  companyContentStatusSchema,
  createCompanyContentSchema,
  listCompanyContentsQuerySchema,
  updateCompanyContentSchema,
} from './company-content.validation.js';

const router = Router();

router.get('/privacy-policy', companyContentController.getPublicPrivacyPolicy);

router.get(
  '/terms',
  requireFullSession,
  requireModulePermission(COMPANY_CONTENTS_MODULE, 'view'),
  companyContentController.listTermsTemplates
);

router.use(requireFullSession);

router.post(
  '/',
  requireModulePermission(COMPANY_CONTENTS_MODULE, 'write'),
  validate(createCompanyContentSchema),
  companyContentController.create
);

router.get(
  '/',
  requireModulePermission(COMPANY_CONTENTS_MODULE, 'view'),
  validate(listCompanyContentsQuerySchema, 'query'),
  companyContentController.list
);

router.get(
  '/:contentId',
  requireModulePermission(COMPANY_CONTENTS_MODULE, 'view'),
  validate(companyContentIdParamSchema, 'params'),
  companyContentController.getOne
);

router.patch(
  '/:contentId',
  requireModulePermission(COMPANY_CONTENTS_MODULE, 'update'),
  validate(companyContentIdParamSchema, 'params'),
  validate(updateCompanyContentSchema),
  companyContentController.update
);

router.patch(
  '/:contentId/status',
  requireModulePermission(COMPANY_CONTENTS_MODULE, 'update'),
  validate(companyContentIdParamSchema, 'params'),
  validate(companyContentStatusSchema),
  companyContentController.setStatus
);

router.patch(
  '/:contentId/default',
  requireModulePermission(COMPANY_CONTENTS_MODULE, 'update'),
  validate(companyContentIdParamSchema, 'params'),
  validate(companyContentDefaultSchema),
  companyContentController.setDefault
);

router.delete(
  '/:contentId',
  requireModulePermission(COMPANY_CONTENTS_MODULE, 'delete'),
  validate(companyContentIdParamSchema, 'params'),
  companyContentController.remove
);

export const companyContentRoutes = router;