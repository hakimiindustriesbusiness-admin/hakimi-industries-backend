export const API_PREFIX = '/api/v1';

export const AUTH_COOKIE_NAME = 'hi_access_token';
export const CSRF_COOKIE_NAME = 'hi_csrf_token';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export const JWT_EXPIRY_SECONDS = 24 * 60 * 60; // 24 hours
export const TEMP_PASSWORD_EXPIRY_MS = 24 * 60 * 60 * 1000;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const PASSWORD_SPECIAL_CHARS = '@#$%&*!';

export const DEFAULT_PAGE = 1;
export const DEFAULT_PER_PAGE = 10;
export const MAX_PER_PAGE = 100;