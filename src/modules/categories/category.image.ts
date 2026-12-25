import { AppError } from '../../shared/errors/AppError.js';
import { buildPublicObjectUrl } from '../storage/object-storage.service.js';
import {
  isAllowedMediaObjectKey,
  parseMediaObjectKey,
} from '../storage/media.module.js';
import type { CategoryImage } from './category.types.js';
import { CATEGORY_ERROR_CODES } from './category.constants.js';

export function isCategoryMediaObjectKey(objectKey: string): boolean {
  const parsed = parseMediaObjectKey(objectKey.trim());
  return parsed?.module === 'categories';
}

export function assertCategoryMediaObjectKey(objectKey: string): void {
  if (!isAllowedMediaObjectKey(objectKey) || !isCategoryMediaObjectKey(objectKey)) {
    throw new AppError(
      'Image key must be from POST /media/upload with module categories (media/categories/...).',
      400,
      CATEGORY_ERROR_CODES.INVALID_IMAGE
    );
  }
}

/** Persist S3/CDN URL from object key (same pattern as media upload). */
export function normalizeCategoryImageInput(
  image: CategoryImage
): CategoryImage {
  const key = image.key.trim();
  assertCategoryMediaObjectKey(key);
  return {
    key,
    url: buildPublicObjectUrl(key),
    alt: image.alt.trim() || 'Category image',
  };
}

/** Rebuild public URL from stored key (list/detail/tree responses). */
export function mapCategoryImageForResponse(
  image: CategoryImage | null | undefined
): CategoryImage | null {
  if (!image?.key?.trim()) {
    return null;
  }
  const key = image.key.trim();
  return {
    key,
    url: buildPublicObjectUrl(key),
    alt: image.alt?.trim() || 'Category image',
  };
}