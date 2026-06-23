import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

export const registerSchema = z.object({
  fullName: z.string().trim().min(3, 'Full name is required.'),
  email: z.string().trim().email('A valid email address is required.'),
  password: passwordSchema,
  companyId: z.string().trim().min(1, 'companyId is required.'),
  departmentId: z.string().trim().min(1, 'departmentId is required.')
});

export const companyApplicationSchema = z.object({
  companyName: z.string().trim().min(2, 'Company name is required.'),
  companyDomain: z.string().trim().min(2).optional().nullable(),
  applicantFullName: z.string().trim().min(3, 'Applicant full name is required.'),
  applicantEmail: z.string().trim().email('A valid email address is required.'),
  applicantPhone: z.string().trim().min(6).optional().nullable(),
  password: passwordSchema,
  notes: z.string().trim().max(1000).optional().nullable()
});

export const loginSchema = z.object({
  email: z.string().trim().email('A valid email address is required.'),
  password: z.string().min(1, 'Password is required.')
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'refreshToken is required.')
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1, 'refreshToken is required.')
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'currentPassword is required.'),
  newPassword: passwordSchema
});

export const firstLoginChangePasswordSchema = z.object({
  newPassword: passwordSchema
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type CompanyApplicationInput = z.infer<typeof companyApplicationSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type FirstLoginChangePasswordInput = z.infer<typeof firstLoginChangePasswordSchema>;
