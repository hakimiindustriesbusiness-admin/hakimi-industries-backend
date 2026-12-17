export const MEDIA_ROOT_PREFIX = 'media/';

/** Folder name under `media/` (e.g. users, logo, products). */
export const MEDIA_MODULE_NAME_PATTERN = /^[a-z][a-z0-9-]{0,62}$/;

export const MEDIA_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export const MEDIA_IMAGE_ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const STORAGE_ERROR_CODES = {
  STORAGE_UNAVAILABLE: 'STORAGE_UNAVAILABLE',
  INVALID_IMAGE: 'INVALID_IMAGE',
  INVALID_OBJECT_KEY: 'INVALID_OBJECT_KEY',
  INVALID_MEDIA_MODULE: 'INVALID_MEDIA_MODULE',
} as const;