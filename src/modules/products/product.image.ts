import { AppError } from '../../shared/errors/AppError.js';
import { buildPublicObjectUrl } from '../storage/object-storage.service.js';
import {
  isAllowedMediaObjectKey,
  parseMediaObjectKey,
} from '../storage/media.module.js';
import type { ProductGalleryImage, ProductImage } from './product.types.js';
import { PRODUCT_ERROR_CODES } from './product.constants.js';

export function isProductMediaObjectKey(objectKey: string): boolean {
  const parsed = parseMediaObjectKey(objectKey.trim());
  return parsed?.module === 'products';
}

export function assertProductMediaObjectKey(objectKey: string): void {
  if (!isAllowedMediaObjectKey(objectKey) || !isProductMediaObjectKey(objectKey)) {
    throw new AppError(
      'Image key must be from POST /media/upload with module products (media/products/...).',
      400,
      PRODUCT_ERROR_CODES.INVALID_IMAGE
    );
  }
}

export function normalizeProductImageInput(image: ProductImage): ProductImage {
  const key = image.key.trim();
  assertProductMediaObjectKey(key);
  return {
    key,
    url: buildPublicObjectUrl(key),
    alt: image.alt.trim() || 'Product image',
  };
}

export function normalizeGalleryImagesInput(images: ProductGalleryImage[]): ProductGalleryImage[] {
  const normalized = images.map((item, index) => {
    const base = normalizeProductImageInput(item);
    const sortOrder =
      typeof item.sortOrder === 'number' && Number.isFinite(item.sortOrder)
        ? Math.max(0, Math.min(9999, Math.trunc(item.sortOrder)))
        : index + 1;
    return { ...base, sortOrder };
  });
  normalized.sort((a, b) => a.sortOrder - b.sortOrder || a.key.localeCompare(b.key));
  return normalized;
}

export function mapProductImageForResponse(
  image: ProductImage | null | undefined
): ProductImage | null {
  if (!image?.key?.trim()) {
    return null;
  }
  const key = image.key.trim();
  return {
    key,
    url: buildPublicObjectUrl(key),
    alt: image.alt?.trim() || 'Product image',
  };
}

export function mapGalleryImagesForResponse(
  images: ProductGalleryImage[] | null | undefined
): ProductGalleryImage[] {
  if (!images?.length) {
    return [];
  }
  return normalizeGalleryImagesInput(
    images.map((img) => ({
      key: img.key,
      url: img.url,
      alt: img.alt,
      sortOrder: img.sortOrder,
    }))
  );
}