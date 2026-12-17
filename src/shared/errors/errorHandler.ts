import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from './AppError.js';
import { sendError } from '../response/response.js';
import { env } from '../../config/env.js';

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, 'NOT_FOUND', 'Resource not found.');
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message);
    return;
  }

  if (err instanceof ZodError) {
    const message = err.issues.map((i) => i.message).join('; ');
    sendError(res, 400, 'VALIDATION_ERROR', message);
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    sendError(res, 400, 'VALIDATION_ERROR', err.message);
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: number }).code === 11000
  ) {
    sendError(res, 409, 'DUPLICATE_KEY', 'A record with this value already exists.');
    return;
  }

  if (err instanceof Error && err.message === 'Not allowed by CORS') {
    sendError(res, 403, 'CORS_FORBIDDEN', 'Origin is not allowed by CORS policy.');
    return;
  }

  if (env.NODE_ENV !== 'production' && err instanceof Error) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
}