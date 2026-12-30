import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { enquiryService } from './enquiry.service.js';
import type { CreateEnquiryInput, UpdateEnquiryInput } from './enquiry.validation.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

export const enquiryController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await enquiryService.create(req.body as CreateEnquiryInput, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 201, 'Enquiry created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await enquiryService.list(
        query as Parameters<typeof enquiryService.list>[0]
      );
      sendPaginated(res, 'Enquiries retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async statistics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await enquiryService.statistics(
        query as Parameters<typeof enquiryService.statistics>[0]
      );
      sendSuccess(res, 200, 'Enquiry statistics retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async listByClient(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await enquiryService.listByClient(String(req.params.clientId), query);
      sendPaginated(
        res,
        'Client enquiries retrieved successfully.',
        result.items,
        result.pagination
      );
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await enquiryService.getById(String(req.params.id));
      sendSuccess(res, 200, 'Enquiry retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await enquiryService.update(
        String(req.params.id),
        req.body as UpdateEnquiryInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Enquiry updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async updatePurchaseStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { purchaseStatus } = req.body as { purchaseStatus: 'pending' | 'purchased' | 'not_purchased' };
      const result = await enquiryService.updatePurchaseStatus(
        String(req.params.id),
        purchaseStatus,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Purchase status updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async addNote(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { message } = req.body as { message: string };
      const result = await enquiryService.addNote(String(req.params.id), message, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 201, 'Internal note added successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async listNotes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const notes = await enquiryService.listNotes(String(req.params.id));
      sendSuccess(res, 200, 'Internal notes retrieved successfully.', notes);
    } catch (err) {
      next(err);
    }
  },

  async deleteAttachment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await enquiryService.deleteAttachment(
        String(req.params.id),
        String(req.params.attachmentId),
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Attachment deleted successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await enquiryService.softDelete(String(req.params.id), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Enquiry deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};