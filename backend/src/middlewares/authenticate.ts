import type { NextFunction, Request, Response } from 'express';
import { UserRole, UserStatus } from '@prisma/client';

import { ApiError } from '../utils/ApiError';
import { verifyAccessToken } from '../utils/jwt';

export function authenticate(request: Request, _response: Response, next: NextFunction): void {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    next(new ApiError(401, 'Authorization token is missing.', 'UNAUTHORIZED'));
    return;
  }

  try {
    const token = authorization.slice(7);
    const payload = verifyAccessToken(token);

    if (payload.type !== 'access') {
      throw new ApiError(401, 'Invalid access token.', 'INVALID_TOKEN');
    }

    request.auth = {
      userId: payload.sub,
      companyId: payload.companyId,
      departmentId: payload.departmentId,
      role: payload.role as UserRole,
      status: payload.status as UserStatus
    };

    next();
  } catch (error) {
    next(new ApiError(401, 'Invalid or expired access token.', 'INVALID_TOKEN'));
  }
}
