import { UserRole, UserStatus } from '@prisma/client';
import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

const userRoleSchema = z.nativeEnum(UserRole);
const userStatusSchema = z.nativeEnum(UserStatus);

export const listUsersQuerySchema = z.object({
  companyId: z.string().trim().min(1).optional(),
  status: userStatusSchema.optional(),
  role: userRoleSchema.optional(),
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

export const listCompanyApplicationsQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20)
});

export const rejectCompanyApplicationSchema = z.object({
  reason: z.string().trim().min(3, 'Reason is required.')
});

export const createAdminUserSchema = z.object({
  fullName: z.string().trim().min(3, 'Full name is required.'),
  email: z.string().trim().email('A valid email address is required.'),
  password: passwordSchema,
  companyId: z.string().trim().min(1, 'companyId is required.'),
  departmentId: z.string().trim().min(1).nullable(),
  role: z.enum(['COMPANY_ADMIN', 'EMPLOYEE'])
});

export const updateAdminUserSchema = z
  .object({
    fullName: z.string().trim().min(3).optional(),
    departmentId: z.string().trim().min(1).nullable().optional(),
    role: z.enum(['COMPANY_ADMIN', 'EMPLOYEE']).optional(),
    status: userStatusSchema.optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided.'
  });

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type ListCompanyApplicationsQuery = z.infer<typeof listCompanyApplicationsQuerySchema>;
export type RejectCompanyApplicationInput = z.infer<typeof rejectCompanyApplicationSchema>;
export type CreateAdminUserInput = z.infer<typeof createAdminUserSchema>;
export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>;
