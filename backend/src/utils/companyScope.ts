import type { UserRole } from '@prisma/client';

import { ApiError } from './ApiError';

type Actor = {
  role: UserRole;
  companyId: string | null;
  userId: string;
};

type Target = {
  id: string;
  companyId: string | null;
};

export function ensureCompanyScope(actor: Actor, target: Target): void {
  if (actor.role === 'SUPER_ADMIN') {
    return;
  }

  if (!actor.companyId || actor.companyId !== target.companyId) {
    throw new ApiError(403, 'You cannot manage users outside your company.', 'COMPANY_SCOPE_FORBIDDEN');
  }
}

export function ensureManagedCompany(actor: Actor, companyId: string): void {
  if (actor.role === 'SUPER_ADMIN') {
    return;
  }

  if (!actor.companyId || actor.companyId !== companyId) {
    throw new ApiError(403, 'You cannot manage another company.', 'COMPANY_SCOPE_FORBIDDEN');
  }
}
