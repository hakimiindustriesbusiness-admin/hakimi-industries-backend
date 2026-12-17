import { AppError } from '../../shared/errors/AppError.js';
import {
  MEDIA_MODULE_NAME_PATTERN,
  MEDIA_ROOT_PREFIX,
  STORAGE_ERROR_CODES,
} from './storage.constants.js';

/** No server default — `module` must be sent from the client (e.g. users, logo). */
export function normalizeMediaModule(raw: string | undefined): string {
  const value = raw?.trim().toLowerCase();
  if (!value) {
    throw new AppError(
      'module is required (folder name under media/, e.g. users, logo).',
      400,
      STORAGE_ERROR_CODES.INVALID_MEDIA_MODULE
    );
  }
  if (!MEDIA_MODULE_NAME_PATTERN.test(value)) {
    throw new AppError(
      'Invalid module name. Use lowercase letters, numbers, and hyphens (e.g. users, logo).',
      400,
      STORAGE_ERROR_CODES.INVALID_MEDIA_MODULE
    );
  }
  return value;
}

export function mediaFolderPrefix(moduleName: string): string {
  return `${MEDIA_ROOT_PREFIX}${moduleName}/`;
}

const OBJECT_KEY_PATTERN = /^media\/([a-z][a-z0-9-]+)\/([^/]+)$/;

export function parseMediaObjectKey(objectKey: string): { module: string; filename: string } | null {
  const normalized = objectKey.trim();
  if (normalized.includes('..')) {
    return null;
  }
  const match = OBJECT_KEY_PATTERN.exec(normalized);
  if (!match?.[1] || !match[2]) {
    return null;
  }
  return { module: match[1], filename: match[2] };
}

export function isAllowedMediaObjectKey(objectKey: string): boolean {
  return parseMediaObjectKey(objectKey) !== null;
}