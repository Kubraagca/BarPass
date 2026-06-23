import { AuditAction } from '@prisma/client';
import { z } from 'zod';

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

const createSchema = z
  .object({
    companyId: z.string().trim().min(1, 'companyId is required.'),
    title: z.string().trim().min(1, 'title is required.'),
    username: z.string().trim().min(1, 'username is required.'),
    password: z.string().min(1, 'password is required.'),
    url: z.string().trim().url('url must be a valid URL.').optional().nullable(),
    domain: z.string().trim().min(1).optional().nullable(),
    notes: z.string().trim().optional().nullable(),
    useInExtension: z.boolean().default(false)
  })
  .superRefine((value, ctx) => {
    if (value.useInExtension && !value.domain && !value.url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'domain or url is required when useInExtension is true.',
        path: ['useInExtension']
      });
    }
  });

export const createCompanySecretSchema = createSchema;

export const updateCompanySecretSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    username: z.string().trim().min(1).optional(),
    password: z.string().min(1).optional(),
    url: z.string().trim().url('url must be a valid URL.').optional().nullable(),
    domain: z.string().trim().min(1).optional().nullable(),
    notes: z.string().trim().optional().nullable(),
    useInExtension: z.boolean().optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided.'
  })
  .superRefine((value, ctx) => {
    if (value.useInExtension === true && !value.domain && !value.url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'domain or url is required when useInExtension is true.',
        path: ['useInExtension']
      });
    }
  });

export const listAdminCompanySecretsQuerySchema = paginationSchema.extend({
  companyId: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).optional(),
  useInExtension: z.coerce.boolean().optional()
});

export const grantPermissionSchema = z.object({
  userId: z.string().trim().min(1).optional(),
  departmentId: z.string().trim().min(1).optional(),
  canView: z.boolean()
}).superRefine((value, ctx) => {
  if (!value.userId && !value.departmentId) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'userId or departmentId is required.' });
  }
});

export const secretActionLogSchema = z.object({
  secretType: z.enum(['COMPANY', 'PRIVATE']),
  secretId: z.string().trim().min(1, 'secretId is required.'),
  action: z.union([z.literal(AuditAction.COPY), z.literal(AuditAction.AUTOFILL)]),
  platform: z.enum(['MOBILE', 'EXTENSION', 'ADMIN_PANEL'])
});

export type CreateCompanySecretInput = z.infer<typeof createCompanySecretSchema>;
export type UpdateCompanySecretInput = z.infer<typeof updateCompanySecretSchema>;
export type ListAdminCompanySecretsQuery = z.infer<typeof listAdminCompanySecretsQuerySchema>;
export type GrantPermissionInput = z.infer<typeof grantPermissionSchema>;
