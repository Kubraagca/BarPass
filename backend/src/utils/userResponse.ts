import type { Prisma } from '@prisma/client';

export const adminUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  role: true,
  status: true,
  mustChangePassword: true,
  companyId: true,
  departmentId: true,
  createdAt: true,
  updatedAt: true,
  approvedAt: true,
  lastLoginAt: true,
  company: {
    select: {
      id: true,
      name: true
    }
  },
  department: {
    select: {
      id: true,
      name: true
    }
  }
} satisfies Prisma.UserSelect;

export type AdminUserRecord = Prisma.UserGetPayload<{ select: typeof adminUserSelect }>;

export function sanitizeUser(user: AdminUserRecord) {
  return {
    id: user.id,
    fullName: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email,
    role: user.role,
    status: user.status,
    mustChangePassword: user.mustChangePassword,
    companyId: user.companyId,
    departmentId: user.departmentId,
    companyName: user.company?.name ?? null,
    departmentName: user.department?.name ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    approvedAt: user.approvedAt,
    lastLoginAt: user.lastLoginAt
  };
}
