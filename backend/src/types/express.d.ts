import type { UserRole, UserStatus } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        companyId: string | null;
        departmentId: string | null;
        role: UserRole;
        status: UserStatus;
      };
    }
  }
}

export {};
