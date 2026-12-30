import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { quotationService } from './quotation.service.js';
import type {
  CalculateQuotationInput,
  CreateQuotationInput,
  UpdateQuotationInput,
} from './quotation.validation.js';
import type { QuotationStatus } from './quotation.constants.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

function quotationIdFrom(req: Request): string {
  return String(req.params.id);
}

export const quotationController = {
  async statistics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await quotationService.statistics(
        query as Parameters<typeof quotationService.statistics>[0]
      );
      sendSuccess(res, 200, 'Quotation statistics retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await quotationService.create(req.body as CreateQuotationInput, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 201, 'Quotation created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await quotationService.list(
        query as Parameters<typeof quotationService.list>[0]
      );
      sendPaginated(res, 'Quotations retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await quotationService.getById(quotationIdFrom(req));
      sendSuccess(res, 200, 'Quotation retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await quotationService.update(
        quotationIdFrom(req),
        req.body as UpdateQuotationInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Quotation updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: QuotationStatus };
      const result = await quotationService.updateStatus(quotationIdFrom(req), status, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Quotation status updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await quotationService.softDelete(quotationIdFrom(req), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Quotation deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },

  async calculate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await quotationService.calculatePreview(
        quotationIdFrom(req),
        req.body as CalculateQuotationInput
      );
      sendSuccess(res, 200, 'Quotation calculation preview.', result);
    } catch (err) {
      next(err);
    }
  },

  async generatePdf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await quotationService.generatePdf(quotationIdFrom(req), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Quotation PDF generated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async getPdf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await quotationService.getCurrentPdfUrl(quotationIdFrom(req));
      sendSuccess(res, 200, 'Quotation PDF URL retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async listPdfVersions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const versions = await quotationService.listPdfVersions(quotationIdFrom(req));
      sendSuccess(res, 200, 'Quotation PDF versions retrieved successfully.', versions);
    } catch (err) {
      next(err);
    }
  },

  async getPdfVersion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await quotationService.getPdfVersionUrl(
        quotationIdFrom(req),
        Number(req.params.version)
      );
      sendSuccess(res, 200, 'Quotation PDF version retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async send(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
      await quotationService.send(
        quotationIdFrom(req),
        req.body as {
          channel?: 'whatsapp' | 'email';
          recipient?: string;
          message?: string;
          subject?: string;
        },
        { userId: auditUserId(req) }
      );
    } catch (err) {
      next(err);
    }
  },

  async deliveryHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rows = await quotationService.listDeliveryHistory(quotationIdFrom(req));
      sendSuccess(res, 200, 'Delivery history retrieved successfully.', rows);
    } catch (err) {
      next(err);
    }
  },
};