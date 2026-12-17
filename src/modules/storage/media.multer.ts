import multer from 'multer';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/errors/AppError.js';
import { MEDIA_MAX_BYTES, STORAGE_ERROR_CODES } from './storage.constants.js';

export const mediaUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MEDIA_MAX_BYTES, files: 1 },
}).single('file');

export function handleMediaUpload(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  mediaUploadMiddleware(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(
          new AppError(
            'Image must be 5 MB or smaller.',
            400,
            STORAGE_ERROR_CODES.INVALID_IMAGE
          )
        );
        return;
      }
      next(new AppError('Invalid image upload.', 400, STORAGE_ERROR_CODES.INVALID_IMAGE));
      return;
    }
    next(err);
  });
}

export type MulterFile = Express.Multer.File;