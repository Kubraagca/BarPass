import { UserStatus } from '@prisma/client';

import { ApiError } from './ApiError';

export function ensureUserCanLogin(status: UserStatus): void {
  if (status === UserStatus.PENDING) {
    throw new ApiError(403, 'Your account is waiting for admin approval.', 'ACCOUNT_PENDING');
  }

  if (status === UserStatus.REJECTED) {
    throw new ApiError(403, 'Your account has been rejected.', 'ACCOUNT_REJECTED');
  }

  if (status === UserStatus.DISABLED) {
    throw new ApiError(403, 'Your account has been disabled.', 'ACCOUNT_DISABLED');
  }
}
