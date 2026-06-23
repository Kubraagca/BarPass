import type { NextFunction, Request, Response } from 'express';

import { ApiError } from '../utils/ApiError';

export function notFoundHandler(
  request: Request,
  _response: Response,
  next: NextFunction
): void {
  next(
    new ApiError(404, `Route not found: ${request.method} ${request.originalUrl}`, 'NOT_FOUND')
  );
}
