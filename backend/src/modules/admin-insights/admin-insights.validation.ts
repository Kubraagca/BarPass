import { AuditAction, AuditPlatform, SecretType } from '@prisma/client';
import { z } from 'zod';

export const accessLogsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  companyId: z.string().trim().min(1).optional(),
  action: z.nativeEnum(AuditAction).optional(),
  platform: z.nativeEnum(AuditPlatform).optional(),
  secretType: z.nativeEnum(SecretType).optional(),
  search: z.string().trim().min(1).optional()
});

export const dashboardStatsQuerySchema = z.object({
  companyId: z.string().trim().min(1).optional()
});

export type AccessLogsQuery = z.infer<typeof accessLogsQuerySchema>;
export type DashboardStatsQuery = z.infer<typeof dashboardStatsQuerySchema>;
