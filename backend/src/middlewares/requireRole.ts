import type { NextFunction, Request, Response } from 'express';
import { UserRole } from '@prisma/client';

import { ApiError } from '../utils/ApiError';

export function requireRole(allowedRoles: UserRole[]) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    if (!request.auth) {
      next(new ApiError(401, 'Authentication is required.', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(request.auth.role)) {
      next(new ApiError(403, 'You do not have permission to access this resource.', 'FORBIDDEN'));
      return;
    }

    next();
  };
}
