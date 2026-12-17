import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';

type RequestPart = 'body' | 'query' | 'params';

declare module 'express-serve-static-core' {
  interface Request {
    validated?: unknown;
    parsedQuery?: unknown;
  }
}

export function validate(
  schema: ZodSchema,
  part: RequestPart = 'body'
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      next(result.error);
      return;
    }
    req.validated = result.data;
    if (part === 'body') {
      req.body = result.data;
    } else if (part === 'params') {
      req.params = result.data as Request['params'];
    } else {
      req.parsedQuery = result.data;
    }
    next();
  };
}