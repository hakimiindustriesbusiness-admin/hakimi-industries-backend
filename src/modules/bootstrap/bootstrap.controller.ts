import type { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../shared/response/response.js';
import { bootstrapService } from './bootstrap.service.js';

export const bootstrapController = {
  async run(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await bootstrapService.bootstrap(req.body);
      sendSuccess(res, 201, 'Bootstrap completed successfully.', result);
    } catch (err) {
      next(err);
    }
  },
};