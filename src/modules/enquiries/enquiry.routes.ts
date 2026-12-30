import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { requireFullSession } from '../auth/auth.middleware.js';
import {
  ENQUIRIES_MODULE,
  requireModulePermission,
} from '../../shared/middleware/modulePermission.middleware.js';
import { enquiryController } from './enquiry.controller.js';
import {
  addInternalNoteSchema,
  createEnquirySchema,
  enquiryAttachmentParamSchema,
  enquiryClientIdParamSchema,
  enquiryIdParamSchema,
  enquiryStatisticsQuerySchema,
  listClientEnquiriesQuerySchema,
  listEnquiriesQuerySchema,
  updateEnquirySchema,
  updatePurchaseStatusSchema,
} from './enquiry.validation.js';

const router = Router();

router.use(requireFullSession);

router.get(
  '/statistics',
  requireModulePermission(ENQUIRIES_MODULE, 'view'),
  validate(enquiryStatisticsQuerySchema, 'query'),
  enquiryController.statistics
);

router.get(
  '/client/:clientId',
  requireModulePermission(ENQUIRIES_MODULE, 'view'),
  validate(enquiryClientIdParamSchema, 'params'),
  validate(listClientEnquiriesQuerySchema, 'query'),
  enquiryController.listByClient
);

router.post(
  '/',
  requireModulePermission(ENQUIRIES_MODULE, 'write'),
  validate(createEnquirySchema),
  enquiryController.create
);

router.get(
  '/',
  requireModulePermission(ENQUIRIES_MODULE, 'view'),
  validate(listEnquiriesQuerySchema, 'query'),
  enquiryController.list
);

router.get(
  '/:id/notes',
  requireModulePermission(ENQUIRIES_MODULE, 'view'),
  validate(enquiryIdParamSchema, 'params'),
  enquiryController.listNotes
);

router.post(
  '/:id/notes',
  requireModulePermission(ENQUIRIES_MODULE, 'update'),
  validate(enquiryIdParamSchema, 'params'),
  validate(addInternalNoteSchema),
  enquiryController.addNote
);

router.patch(
  '/:id/purchase-status',
  requireModulePermission(ENQUIRIES_MODULE, 'update'),
  validate(enquiryIdParamSchema, 'params'),
  validate(updatePurchaseStatusSchema),
  enquiryController.updatePurchaseStatus
);

router.delete(
  '/:id/attachments/:attachmentId',
  requireModulePermission(ENQUIRIES_MODULE, 'update'),
  validate(enquiryAttachmentParamSchema, 'params'),
  enquiryController.deleteAttachment
);

router.get(
  '/:id',
  requireModulePermission(ENQUIRIES_MODULE, 'view'),
  validate(enquiryIdParamSchema, 'params'),
  enquiryController.getOne
);

router.put(
  '/:id',
  requireModulePermission(ENQUIRIES_MODULE, 'update'),
  validate(enquiryIdParamSchema, 'params'),
  validate(updateEnquirySchema),
  enquiryController.update
);

router.delete(
  '/:id',
  requireModulePermission(ENQUIRIES_MODULE, 'delete'),
  validate(enquiryIdParamSchema, 'params'),
  enquiryController.remove
);

export const enquiryRoutes = router;