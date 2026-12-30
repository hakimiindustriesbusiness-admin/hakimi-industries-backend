import { Types } from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { buildPublicObjectUrl } from '../storage/object-storage.service.js';
import {
  isAllowedMediaObjectKey,
  parseMediaObjectKey,
} from '../storage/media.module.js';
import { MEDIA_IMAGE_ALLOWED_MIME, MEDIA_MAX_BYTES } from '../storage/storage.constants.js';
import { ENQUIRY_ERROR_CODES, ENQUIRY_MEDIA_MODULE } from './enquiry.constants.js';
import type { EnquiryAttachment } from './enquiry.types.js';

export function isEnquiryMediaObjectKey(objectKey: string): boolean {
  const parsed = parseMediaObjectKey(objectKey.trim());
  return parsed?.module === ENQUIRY_MEDIA_MODULE;
}

export function normalizeAttachmentInput(
  raw: {
    fileName: string;
    fileKey: string;
    mimeType: string;
    fileSize: number;
    fileUrl?: string;
  },
  uploadedBy: Types.ObjectId
): EnquiryAttachment {
  const fileKey = raw.fileKey.trim();
  if (!isAllowedMediaObjectKey(fileKey) || !isEnquiryMediaObjectKey(fileKey)) {
    throw new AppError(
      `Attachment key must be from POST /media/upload with module ${ENQUIRY_MEDIA_MODULE}.`,
      400,
      ENQUIRY_ERROR_CODES.INVALID_ATTACHMENT
    );
  }
  const mimeType = raw.mimeType.trim().toLowerCase();
  if (!MEDIA_IMAGE_ALLOWED_MIME.has(mimeType)) {
    throw new AppError(
      'Only JPEG, PNG, and WebP attachments are allowed.',
      400,
      ENQUIRY_ERROR_CODES.INVALID_ATTACHMENT
    );
  }
  if (raw.fileSize < 1 || raw.fileSize > MEDIA_MAX_BYTES) {
    throw new AppError(
      'Attachment must be between 1 byte and 5 MB.',
      400,
      ENQUIRY_ERROR_CODES.INVALID_ATTACHMENT
    );
  }
  const fileName = raw.fileName.trim();
  if (!fileName) {
    throw new AppError('fileName is required.', 400, ENQUIRY_ERROR_CODES.INVALID_ATTACHMENT);
  }

  return {
    _id: new Types.ObjectId(),
    fileName,
    fileKey,
    fileUrl: buildPublicObjectUrl(fileKey),
    mimeType,
    fileSize: raw.fileSize,
    uploadedAt: new Date(),
    uploadedBy,
  };
}