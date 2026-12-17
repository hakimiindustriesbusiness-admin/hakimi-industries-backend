import type { Response } from 'express';

export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
  meta: Record<string, unknown> = {}
): void {
  res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  });
}

export function sendPaginated<T>(
  res: Response,
  message: string,
  data: T[],
  pagination: PaginationMeta
): void {
  sendSuccess(res, 200, message, data, { pagination });
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  meta: Record<string, unknown> = {}
): void {
  res.status(statusCode).json({
    success: false,
    error: { code, message },
    meta,
  });
}