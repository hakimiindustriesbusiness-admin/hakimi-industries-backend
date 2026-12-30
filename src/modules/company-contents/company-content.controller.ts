import type { Request, Response, NextFunction } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/response/response.js';
import { companyContentService } from './company-content.service.js';
import type { CreateCompanyContentInput, UpdateCompanyContentInput } from './company-content.validation.js';
import type { CompanyContentStatus } from './company-content.constants.js';

function auditUserId(req: Request) {
  return req.auth!.user._id;
}

export const companyContentController = {
  async getPublicPrivacyPolicy(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await companyContentService.getPublicPrivacyPolicy();
      sendSuccess(res, 200, 'Privacy policy retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async listTermsTemplates(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await companyContentService.listActiveTermsTemplates();
      sendSuccess(res, 200, 'Terms templates retrieved successfully.', items);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await companyContentService.create(req.body as CreateCompanyContentInput, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 201, 'Company content created successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.parsedQuery ?? req.query) as Record<string, unknown>;
      const result = await companyContentService.list(
        query as Parameters<typeof companyContentService.list>[0]
      );
      sendPaginated(res, 'Company contents retrieved successfully.', result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await companyContentService.getById(String(req.params.contentId));
      sendSuccess(res, 200, 'Company content retrieved successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await companyContentService.update(
        String(req.params.contentId),
        req.body as UpdateCompanyContentInput,
        { userId: auditUserId(req) }
      );
      sendSuccess(res, 200, 'Company content updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: CompanyContentStatus };
      const result = await companyContentService.setStatus(String(req.params.contentId), status, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Company content status updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async setDefault(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { isDefault } = req.body as { isDefault: boolean };
      const result = await companyContentService.setDefault(String(req.params.contentId), isDefault, {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Default template updated successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await companyContentService.softDelete(String(req.params.contentId), {
        userId: auditUserId(req),
      });
      sendSuccess(res, 200, 'Company content deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};