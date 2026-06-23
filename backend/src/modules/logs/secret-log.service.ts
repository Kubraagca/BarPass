import { AuditAction, AuditPlatform, Prisma, SecretType, UserRole } from '@prisma/client';

import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';

type Actor = NonNullable<Express.Request['auth']>;

export async function createCompanySecretLog(input: {
  actor: Actor;
  companyId: string;
  companySecretId: string;
  action: AuditAction;
  platform?: AuditPlatform;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  await prisma.secretAccessLog.create({
    data: {
      companyId: input.companyId,
      userId: input.actor.userId,
      companySecretId: input.companySecretId,
      secretType: SecretType.COMPANY,
      action: input.action,
      platform: input.platform ?? AuditPlatform.BACKEND_API,
      ipAddress: input.ipAddress ?? undefined,
      userAgent: input.userAgent ?? undefined,
      metadata: input.metadata
    }
  });
}

export async function createPrivateSecretLog(input: {
  actor: Actor;
  privateSecretId: string;
  action: AuditAction;
  platform?: AuditPlatform;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  await prisma.secretAccessLog.create({
    data: {
      companyId: input.actor.companyId ?? undefined,
      userId: input.actor.userId,
      privateSecretId: input.privateSecretId,
      secretType: SecretType.PRIVATE,
      action: input.action,
      platform: input.platform ?? AuditPlatform.BACKEND_API,
      ipAddress: input.ipAddress ?? undefined,
      userAgent: input.userAgent ?? undefined,
      metadata: input.metadata
    }
  });
}

export async function assertCanAccessCompanySecret(actor: Actor, secretId: string) {
  const secret = await prisma.companySecret.findUnique({
    where: { id: secretId },
    select: {
      id: true,
      companyId: true,
      deletedAt: true,
      permissions: {
        where: {
          userId: actor.userId,
          isActive: true
        },
        select: { id: true }
      },
      departmentPermissions: {
        where: {
          departmentId: actor.departmentId ?? '',
          isActive: true
        },
        select: { id: true }
      }
    }
  });

  if (!secret || secret.deletedAt) {
    throw new ApiError(404, 'Company secret not found.', 'COMPANY_SECRET_NOT_FOUND');
  }

  if (actor.role === UserRole.SUPER_ADMIN) {
    return secret;
  }

  if (actor.role === UserRole.COMPANY_ADMIN && actor.companyId === secret.companyId) {
    return secret;
  }

  if (actor.role === UserRole.EMPLOYEE && (secret.permissions.length > 0 || secret.departmentPermissions.length > 0)) {
    return secret;
  }

  throw new ApiError(403, 'You are not allowed to access this company secret.', 'SECRET_FORBIDDEN');
}

export async function assertCanAccessPrivateSecret(actor: Actor, secretId: string) {
  const secret = await prisma.privateSecret.findFirst({
    where: {
      id: secretId,
      userId: actor.userId,
      deletedAt: null
    },
    select: {
      id: true,
      userId: true
    }
  });

  if (!secret) {
    throw new ApiError(404, 'Private secret not found.', 'PRIVATE_SECRET_NOT_FOUND');
  }

  return secret;
}
