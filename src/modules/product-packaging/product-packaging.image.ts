import { AppError } from '../../shared/errors/AppError.js';
import { buildPublicObjectUrl } from '../storage/object-storage.service.js';
import {
  isAllowedMediaObjectKey,
  parseMediaObjectKey,
} from '../storage/media.module.js';
import { PRODUCT_PACKAGING_ERROR_CODES, PACKAGING_MEDIA_MODULE } from './product-packaging.constants.js';
import type { PackagingImage } from './product-packaging.types.js';

export function isProductPackagingMediaObjectKey(objectKey: string): boolean {
  const parsed = parseMediaObjectKey(objectKey.trim());
  return parsed?.module === PACKAGING_MEDIA_MODULE;
}

export function normalizePackagingImageInput(image: PackagingImage): PackagingImage {
  const key = image.key.trim();
  if (!isAllowedMediaObjectKey(key) || !isProductPackagingMediaObjectKey(key)) {
    throw new AppError(
      `Image key must be from POST /media/upload with module ${PACKAGING_MEDIA_MODULE} (media/${PACKAGING_MEDIA_MODULE}/...).`,
      400,
      PRODUCT_PACKAGING_ERROR_CODES.INVALID_IMAGE
    );
  }
  return {
    key,
    url: buildPublicObjectUrl(key),
    alt: image.alt.trim() || 'Packaging image',
  };
}

export function mapPackagingImageForResponse(
  image: PackagingImage | null | undefined
): PackagingImage | null {
  let key = image?.key?.trim();
  if (!key && image?.url?.trim()) {
    const match = /media\/product-packaging\/[^/?#]+/i.exec(image.url);
    if (match?.[0]) {
      key = match[0];
    }
  }
  if (!key) {
    return null;
  }
  return {
    key,
    url: buildPublicObjectUrl(key),
    alt: image?.alt?.trim() || 'Packaging image',
  };
}