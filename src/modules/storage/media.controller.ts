import type { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../shared/response/response.js';
import { mediaService } from './media.service.js';

export const mediaController = {
  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const moduleName = req.body?.module as string | undefined;
      const result = await mediaService.upload(req.file, moduleName);
      sendSuccess(res, 201, 'File uploaded successfully.', result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { objectKey } = req.body as { objectKey: string };
      await mediaService.remove(objectKey);
      sendSuccess(res, 200, 'File deleted successfully.', null);
    } catch (err) {
      next(err);
    }
  },
};