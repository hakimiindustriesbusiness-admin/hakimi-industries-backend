import { randomUUID } from 'crypto';
import { AppError } from '../../shared/errors/AppError.js';
import {
  MEDIA_IMAGE_ALLOWED_MIME,
  MEDIA_MAX_BYTES,
  STORAGE_ERROR_CODES,
} from './storage.constants.js';
import { buildPublicObjectUrl, s3Service } from './s3.service.js';
import type { MulterFile } from './media.multer.js';
import type { StoredMediaObject } from './media.types.js';
import {
  isAllowedMediaObjectKey,
  mediaFolderPrefix,
  normalizeMediaModule,
  parseMediaObjectKey,
} from './media.module.js';

const MIME_EXTENSION: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export function assertAllowedObjectKey(objectKey: string): void {
  if (!isAllowedMediaObjectKey(objectKey)) {
    throw new AppError('Invalid object key.', 400, STORAGE_ERROR_CODES.INVALID_OBJECT_KEY);
  }
}

export function validateMediaImageFile(file: MulterFile | undefined): MulterFile {
  if (!file) {
    throw new AppError('Image file is required.', 400, STORAGE_ERROR_CODES.INVALID_IMAGE);
  }
  if (!MEDIA_IMAGE_ALLOWED_MIME.has(file.mimetype)) {
    throw new AppError(
      'Only JPEG, PNG, and WebP images are allowed.',
      400,
      STORAGE_ERROR_CODES.INVALID_IMAGE
    );
  }
  if (file.size > MEDIA_MAX_BYTES) {
    throw new AppError(
      'Image must be 5 MB or smaller.',
      400,
      STORAGE_ERROR_CODES.INVALID_IMAGE
    );
  }
  return file;
}

export const mediaService = {
  async upload(
    file: MulterFile | undefined,
    moduleInput: string | undefined
  ): Promise<StoredMediaObject & { module: string }> {
    s3Service.assertConfigured();
    const moduleName = normalizeMediaModule(moduleInput);
    const safeFile = validateMediaImageFile(file);
    const extension = MIME_EXTENSION[safeFile.mimetype] ?? '';
    const prefix = mediaFolderPrefix(moduleName);
    const objectKey = `${prefix}${randomUUID()}${extension}`;

    await s3Service.putObject({
      key: objectKey,
      body: safeFile.buffer,
      contentType: safeFile.mimetype,
    });

    return {
      module: moduleName,
      objectKey,
      objectURL: buildPublicObjectUrl(objectKey),
    };
  },

  async remove(objectKey: string): Promise<void> {
    s3Service.assertConfigured();
    assertAllowedObjectKey(objectKey);
    const parsed = parseMediaObjectKey(objectKey);
    if (!parsed) {
      throw new AppError('Invalid object key.', 400, STORAGE_ERROR_CODES.INVALID_OBJECT_KEY);
    }
    await s3Service.deleteObject(objectKey.trim());
  },
};