import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  QUOTATIONS_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { quotationController } from './quotation.controller.js';
import {
  calculateQuotationSchema,
  createQuotationSchema,
  generatePdfSchema,
  listQuotationsQuerySchema,
  quotationIdParamSchema,
  quotationPdfVersionParamSchema,
  quotationStatisticsQuerySchema,
  sendQuotationSchema,
  updateQuotationSchema,
  updateQuotationStatusSchema,
} from './quotation.validation.js';

const router = Router();

router.use(requireFullSession);

router.get(
  '/statistics',
  requireModulePermission(QUOTATIONS_MODULE, 'view'),
  validate(quotationStatisticsQuerySchema, 'query'),
  quotationController.statistics
);

router.get(
  '/',
  requireModulePermission(QUOTATIONS_MODULE, 'view'),
  validate(listQuotationsQuerySchema, 'query'),
  quotationController.list
);

router.post(
  '/',
  requireModulePermission(QUOTATIONS_MODULE, 'write'),
  validate(createQuotationSchema),
  quotationController.create
);

router.get(
  '/:id/pdf-versions/:version',
  requireModulePermission(QUOTATIONS_MODULE, 'view'),
  validate(quotationPdfVersionParamSchema, 'params'),
  quotationController.getPdfVersion
);

router.get(
  '/:id/pdf-versions',
  requireModulePermission(QUOTATIONS_MODULE, 'view'),
  validate(quotationIdParamSchema, 'params'),
  quotationController.listPdfVersions
);

router.get(
  '/:id/pdf',
  requireModulePermission(QUOTATIONS_MODULE, 'view'),
  validate(quotationIdParamSchema, 'params'),
  quotationController.getPdf
);

router.get(
  '/:id/delivery-history',
  requireModulePermission(QUOTATIONS_MODULE, 'view'),
  validate(quotationIdParamSchema, 'params'),
  quotationController.deliveryHistory
);

router.post(
  '/:id/calculate',
  requireModulePermission(QUOTATIONS_MODULE, 'view'),
  validate(quotationIdParamSchema, 'params'),
  validate(calculateQuotationSchema),
  quotationController.calculate
);

router.post(
  '/:id/generate-pdf',
  requireModulePermission(QUOTATIONS_MODULE, 'update'),
  validate(quotationIdParamSchema, 'params'),
  validate(generatePdfSchema),
  quotationController.generatePdf
);

router.post(
  '/:id/send',
  requireModulePermission(QUOTATIONS_MODULE, 'update'),
  validate(quotationIdParamSchema, 'params'),
  validate(sendQuotationSchema),
  quotationController.send
);

router.patch(
  '/:id/status',
  requireModulePermission(QUOTATIONS_MODULE, 'update'),
  validate(quotationIdParamSchema, 'params'),
  validate(updateQuotationStatusSchema),
  quotationController.updateStatus
);

router.get(
  '/:id',
  requireModulePermission(QUOTATIONS_MODULE, 'view'),
  validate(quotationIdParamSchema, 'params'),
  quotationController.getOne
);

router.patch(
  '/:id',
  requireModulePermission(QUOTATIONS_MODULE, 'update'),
  validate(quotationIdParamSchema, 'params'),
  validate(updateQuotationSchema),
  quotationController.update
);

router.delete(
  '/:id',
  requireModulePermission(QUOTATIONS_MODULE, 'delete'),
  validate(quotationIdParamSchema, 'params'),
  quotationController.remove
);

export const quotationRoutes = router;