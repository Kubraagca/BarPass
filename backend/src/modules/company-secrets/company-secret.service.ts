import { AuditAction, AuditPlatform, Prisma, UserRole } from '@prisma/client';

import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { ensureCompanyScope, ensureManagedCompany } from '../../utils/companyScope';
import { decryptWithKey, encryptWithKey, getDecryptedCompanyKey } from '../encryption/encryption.service';
import { assertCanAccessCompanySecret, createCompanySecretLog } from '../logs/secret-log.service';
import {
  notifyCompanySecretPermissionGranted,
  notifyCompanySecretPermissionRevoked,
  notifyCompanySecretUpdated
} from '../notifications/notification.service';
import type {
  CreateCompanySecretInput,
  GrantPermissionInput,
  ListAdminCompanySecretsQuery,
  UpdateCompanySecretInput
} from './company-secret.validation';

type Actor = NonNullable<Express.Request['auth']>;
type SecretPayload = { username: string; password: string; notes: string | null };

const companySecretSelect = {
  id: true,
  companyId: true,
  title: true,
  encryptedPayload: true,
  iv: true,
  authTag: true,
  keyVersion: true,
  url: true,
  domain: true,
  useInExtension: true,
  version: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true
} satisfies Prisma.CompanySecretSelect;

type CompanySecretRecord = Prisma.CompanySecretGetPayload<{ select: typeof companySecretSelect }>;

function toStoredPayload(payload: SecretPayload, companyKey: string) {
  const encryptedPayloadString = encryptWithKey(JSON.stringify(payload), companyKey);
  const parsed = JSON.parse(encryptedPayloadString) as { iv: string; authTag: string; cipherText: string };
  return { encryptedPayload: parsed.cipherText, iv: parsed.iv, authTag: parsed.authTag };
}

function decryptSecretPayload(secret: CompanySecretRecord, companyKey: string): SecretPayload {
  const decrypted = decryptWithKey(
    JSON.stringify({ iv: secret.iv, authTag: secret.authTag, cipherText: secret.encryptedPayload }),
    companyKey
  );
  return JSON.parse(decrypted) as SecretPayload;
}

function mapSecretResponse(secret: CompanySecretRecord, payload: SecretPayload) {
  return {
    id: secret.id,
    companyId: secret.companyId,
    title: secret.title,
    username: payload.username,
    password: payload.password,
    url: secret.url,
    domain: secret.domain,
    notes: payload.notes,
    useInExtension: secret.useInExtension,
    version: secret.version,
    keyVersion: secret.keyVersion,
    createdAt: secret.createdAt,
    updatedAt: secret.updatedAt
  };
}

async function getAdminScopedSecret(actor: Actor, secretId: string) {
  const secret = await prisma.companySecret.findUnique({ where: { id: secretId }, select: companySecretSelect });
  if (!secret || secret.deletedAt) {
    throw new ApiError(404, 'Company secret not found.', 'COMPANY_SECRET_NOT_FOUND');
  }
  ensureCompanyScope(actor, { id: secret.id, companyId: secret.companyId });
  return secret;
}

async function ensureCompanySecretKeyExists(companyId: string) {
  const companyKey = await prisma.companyEncryptionKey.findUnique({ where: { companyId }, select: { id: true } });
  if (!companyKey) {
    throw new ApiError(400, 'Company secret key does not exist.', 'COMPANY_KEY_NOT_FOUND');
  }
}

async function ensureUserWithinCompany(companyId: string, userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, companyId },
    select: {
      id: true, companyId: true, role: true, email: true, firstName: true, lastName: true,
      status: true, departmentId: true
    }
  });
  if (!user) {
    throw new ApiError(404, 'User not found in this company.', 'USER_NOT_FOUND');
  }
  return user;
}

async function ensureDepartmentWithinCompany(companyId: string, departmentId: string) {
  const department = await prisma.department.findFirst({
    where: { id: departmentId, companyId },
    select: { id: true, name: true, companyId: true }
  });
  if (!department) {
    throw new ApiError(404, 'Department not found in this company.', 'DEPARTMENT_NOT_FOUND');
  }
  return department;
}

export async function createCompanySecret(actor: Actor, input: CreateCompanySecretInput, requestMeta?: { ipAddress?: string | null; userAgent?: string | null }) {
  ensureManagedCompany(actor, input.companyId);
  await ensureCompanySecretKeyExists(input.companyId);
  const companyKey = await getDecryptedCompanyKey(input.companyId);
  const storedPayload = toStoredPayload({ username: input.username, password: input.password, notes: input.notes ?? null }, companyKey);

  const secret = await prisma.companySecret.create({
    data: {
      companyId: input.companyId,
      createdByUserId: actor.userId,
      updatedByUserId: actor.userId,
      title: input.title,
      encryptedPayload: storedPayload.encryptedPayload,
      iv: storedPayload.iv,
      authTag: storedPayload.authTag,
      url: input.url ?? null,
      domain: input.domain ?? null,
      useInExtension: input.useInExtension,
      version: 1
    },
    select: companySecretSelect
  });

  await createCompanySecretLog({
    actor, companyId: secret.companyId, companySecretId: secret.id, action: AuditAction.CREATE,
    metadata: { title: secret.title }, ipAddress: requestMeta?.ipAddress, userAgent: requestMeta?.userAgent
  });

  return { message: 'Company secret created successfully.', secret: mapSecretResponse(secret, { username: input.username, password: input.password, notes: input.notes ?? null }) };
}

export async function listAdminCompanySecrets(actor: Actor, query: ListAdminCompanySecretsQuery) {
  if (actor.role === UserRole.COMPANY_ADMIN) {
    if (!actor.companyId) throw new ApiError(403, 'Company admin company scope is missing.', 'COMPANY_SCOPE_FORBIDDEN');
    if (query.companyId && query.companyId !== actor.companyId) throw new ApiError(403, 'You cannot access another company.', 'COMPANY_SCOPE_FORBIDDEN');
  }
  const companyId = actor.role === UserRole.COMPANY_ADMIN ? actor.companyId : query.companyId;
  const where: Prisma.CompanySecretWhereInput = { deletedAt: null, companyId: companyId ?? undefined };
  if (query.search) where.OR = [{ title: { contains: query.search } }, { domain: { contains: query.search } }, { url: { contains: query.search } }];
  if (query.useInExtension !== undefined) where.useInExtension = query.useInExtension;
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await prisma.$transaction([
    prisma.companySecret.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: query.limit, select: companySecretSelect }),
    prisma.companySecret.count({ where })
  ]);
  const groupedKeys = new Map<string, string>();
  const secrets = await Promise.all(items.map(async (secret) => {
    let companyKey = groupedKeys.get(secret.companyId);
    if (!companyKey) { companyKey = await getDecryptedCompanyKey(secret.companyId); groupedKeys.set(secret.companyId, companyKey); }
    return mapSecretResponse(secret, decryptSecretPayload(secret, companyKey));
  }));
  return { secrets, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.max(1, Math.ceil(total / query.limit)) } };
}

export async function getAdminCompanySecret(actor: Actor, secretId: string, requestMeta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const secret = await getAdminScopedSecret(actor, secretId);
  const companyKey = await getDecryptedCompanyKey(secret.companyId);
  const payload = decryptSecretPayload(secret, companyKey);
  await createCompanySecretLog({ actor, companyId: secret.companyId, companySecretId: secret.id, action: AuditAction.VIEW, metadata: { source: 'admin-detail' }, ipAddress: requestMeta?.ipAddress, userAgent: requestMeta?.userAgent });
  return { secret: mapSecretResponse(secret, payload) };
}

export async function updateCompanySecret(actor: Actor, secretId: string, input: UpdateCompanySecretInput, requestMeta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const secret = await getAdminScopedSecret(actor, secretId);
  const companyKey = await getDecryptedCompanyKey(secret.companyId);
  const currentPayload = decryptSecretPayload(secret, companyKey);
  const nextPayload: SecretPayload = {
    username: input.username ?? currentPayload.username,
    password: input.password ?? currentPayload.password,
    notes: input.notes === undefined ? currentPayload.notes : input.notes ?? null
  };
  const storedPayload = toStoredPayload(nextPayload, companyKey);
  const updated = await prisma.companySecret.update({
    where: { id: secretId },
    data: {
      title: input.title ?? secret.title,
      encryptedPayload: storedPayload.encryptedPayload,
      iv: storedPayload.iv,
      authTag: storedPayload.authTag,
      url: input.url === undefined ? secret.url : input.url ?? null,
      domain: input.domain === undefined ? secret.domain : input.domain ?? null,
      useInExtension: input.useInExtension ?? secret.useInExtension,
      version: { increment: 1 },
      updatedByUserId: actor.userId
    },
    select: companySecretSelect
  });
  const targetUsers = await prisma.companySecretPermission.findMany({
    where: {
      companySecretId: secret.id,
      isActive: true
    },
    select: {
      userId: true
    }
  });
  const targetDepartmentUsers = await prisma.companySecretDepartmentPermission.findMany({
    where: {
      companySecretId: secret.id,
      isActive: true
    },
    select: {
      department: {
        select: {
          users: {
            where: { status: 'ACTIVE' },
            select: { id: true }
          }
        }
      }
    }
  });
  const allTargetUserIds = new Set<string>(targetUsers.map((item) => item.userId));
  targetDepartmentUsers.forEach((item: { department: { users: Array<{ id: string }> } }) => {
    item.department.users.forEach((user: { id: string }) => allTargetUserIds.add(user.id));
  });
  const notificationResult = await notifyCompanySecretUpdated({
    userIds: Array.from(allTargetUserIds),
    companyId: secret.companyId,
    secretId: secret.id,
    title: updated.title
  });
  await createCompanySecretLog({ actor, companyId: secret.companyId, companySecretId: secret.id, action: AuditAction.UPDATE, metadata: { title: updated.title, notification: notificationResult }, ipAddress: requestMeta?.ipAddress, userAgent: requestMeta?.userAgent });
  return { message: 'Company secret updated successfully.', notification: notificationResult, secret: mapSecretResponse(updated, nextPayload) };
}

export async function deleteCompanySecret(actor: Actor, secretId: string, requestMeta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const secret = await getAdminScopedSecret(actor, secretId);
  await prisma.companySecret.update({ where: { id: secretId }, data: { deletedAt: new Date(), updatedByUserId: actor.userId, version: { increment: 1 } } });
  await createCompanySecretLog({ actor, companyId: secret.companyId, companySecretId: secret.id, action: AuditAction.DELETE, metadata: { title: secret.title }, ipAddress: requestMeta?.ipAddress, userAgent: requestMeta?.userAgent });
  return { message: 'Company secret deleted successfully.' };
}

export async function grantCompanySecretPermission(actor: Actor, secretId: string, input: GrantPermissionInput, requestMeta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const secret = await getAdminScopedSecret(actor, secretId);
  let notificationResult: Prisma.InputJsonValue | null = null;

  if (input.userId) {
    const user = await ensureUserWithinCompany(secret.companyId, input.userId);
    const existing = await prisma.companySecretPermission.findUnique({ where: { companySecretId_userId: { companySecretId: secret.id, userId: user.id } }, select: { id: true } });
    if (existing) {
      await prisma.companySecretPermission.update({ where: { id: existing.id }, data: { isActive: input.canView, revokedAt: input.canView ? null : new Date(), updatedByUserId: actor.userId, grantedByUserId: actor.userId } });
    } else {
      await prisma.companySecretPermission.create({ data: { companySecretId: secret.id, userId: user.id, grantedByUserId: actor.userId, updatedByUserId: actor.userId, isActive: input.canView, revokedAt: input.canView ? null : new Date() } });
    }
    notificationResult = input.canView
      ? await notifyCompanySecretPermissionGranted({
          userId: user.id,
          companyId: secret.companyId,
          secretId: secret.id,
          title: secret.title
        })
      : await notifyCompanySecretPermissionRevoked({
          userId: user.id,
          companyId: secret.companyId,
          secretId: secret.id,
          title: secret.title
        });
    await createCompanySecretLog({ actor, companyId: secret.companyId, companySecretId: secret.id, action: AuditAction.GRANT_PERMISSION, metadata: { targetUserId: user.id, canView: input.canView }, ipAddress: requestMeta?.ipAddress, userAgent: requestMeta?.userAgent });
  }

  if (input.departmentId) {
    const department = await ensureDepartmentWithinCompany(secret.companyId, input.departmentId);
    const existing = await prisma.companySecretDepartmentPermission.findUnique({
      where: {
        companySecretId_departmentId: {
          companySecretId: secret.id,
          departmentId: department.id
        }
      },
      select: { id: true }
    });
    if (existing) {
      await prisma.companySecretDepartmentPermission.update({
        where: { id: existing.id },
        data: {
          isActive: input.canView,
          revokedAt: input.canView ? null : new Date(),
          updatedByUserId: actor.userId,
          grantedByUserId: actor.userId
        }
      });
    } else {
      await prisma.companySecretDepartmentPermission.create({
        data: {
          companySecretId: secret.id,
          departmentId: department.id,
          grantedByUserId: actor.userId,
          updatedByUserId: actor.userId,
          isActive: input.canView,
          revokedAt: input.canView ? null : new Date()
        }
      });
    }
    await createCompanySecretLog({
      actor,
      companyId: secret.companyId,
      companySecretId: secret.id,
      action: AuditAction.GRANT_PERMISSION,
      metadata: { targetDepartmentId: department.id, canView: input.canView },
      ipAddress: requestMeta?.ipAddress,
      userAgent: requestMeta?.userAgent
    });
  }
  return { message: 'Permission granted successfully.', notification: notificationResult };
}

export async function revokeCompanySecretPermission(actor: Actor, secretId: string, userId: string, requestMeta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const secret = await getAdminScopedSecret(actor, secretId);
  const user = await ensureUserWithinCompany(secret.companyId, userId);
  const permission = await prisma.companySecretPermission.findUnique({ where: { companySecretId_userId: { companySecretId: secret.id, userId: user.id } }, select: { id: true } });
  if (!permission) throw new ApiError(404, 'Permission not found.', 'PERMISSION_NOT_FOUND');
  await prisma.companySecretPermission.update({ where: { id: permission.id }, data: { isActive: false, revokedAt: new Date(), updatedByUserId: actor.userId } });
  const notificationResult = await notifyCompanySecretPermissionRevoked({
    userId: user.id,
    companyId: secret.companyId,
    secretId: secret.id,
    title: secret.title
  });
  await createCompanySecretLog({ actor, companyId: secret.companyId, companySecretId: secret.id, action: AuditAction.REVOKE_PERMISSION, metadata: { targetUserId: user.id, notification: notificationResult }, ipAddress: requestMeta?.ipAddress, userAgent: requestMeta?.userAgent });
  return { message: 'Permission revoked successfully.', notification: notificationResult };
}

export async function listCompanySecretPermissions(actor: Actor, secretId: string) {
  const secret = await getAdminScopedSecret(actor, secretId);
  const permissions = await prisma.companySecretPermission.findMany({
    where: { companySecretId: secret.id, isActive: true },
    orderBy: { createdAt: 'desc' },
    select: {
      userId: true, isActive: true, grantedAt: true, revokedAt: true,
      user: { select: { id: true, firstName: true, lastName: true, email: true, role: true, status: true, companyId: true, departmentId: true } }
    }
  });
  const departmentPermissions = await prisma.companySecretDepartmentPermission.findMany({
    where: { companySecretId: secret.id, isActive: true },
    orderBy: { createdAt: 'desc' },
    select: {
      departmentId: true, isActive: true, grantedAt: true, revokedAt: true,
      department: { select: { id: true, name: true, companyId: true } }
    }
  });
  return {
    userPermissions: permissions.map((permission) => ({
      userId: permission.userId,
      canView: permission.isActive,
      grantedAt: permission.grantedAt,
      revokedAt: permission.revokedAt,
      user: {
        id: permission.user.id,
        fullName: `${permission.user.firstName} ${permission.user.lastName}`.trim(),
        email: permission.user.email,
        role: permission.user.role,
        status: permission.user.status,
        companyId: permission.user.companyId,
        departmentId: permission.user.departmentId
      }
    })),
    departmentPermissions: departmentPermissions.map((permission: {
      departmentId: string;
      isActive: boolean;
      grantedAt: Date;
      revokedAt: Date | null;
      department: { id: string; name: string; companyId: string };
    }) => ({
      departmentId: permission.departmentId,
      canView: permission.isActive,
      grantedAt: permission.grantedAt,
      revokedAt: permission.revokedAt,
      department: {
        id: permission.department.id,
        name: permission.department.name,
        companyId: permission.department.companyId
      }
    }))
  };
}

export async function listMyCompanySecrets(actor: Actor) {
  const where: Prisma.CompanySecretWhereInput = { deletedAt: null };
  if (actor.role === UserRole.COMPANY_ADMIN) {
    where.companyId = actor.companyId ?? undefined;
  } else if (actor.role === UserRole.EMPLOYEE) {
    where.OR = [
      { permissions: { some: { userId: actor.userId, isActive: true } } },
      { departmentPermissions: { some: { departmentId: actor.departmentId ?? '', isActive: true } } }
    ];
  }
  const secrets = await prisma.companySecret.findMany({ where, orderBy: { createdAt: 'desc' }, select: companySecretSelect });
  const groupedKeys = new Map<string, string>();
  const items = await Promise.all(secrets.map(async (secret) => {
    let companyKey = groupedKeys.get(secret.companyId);
    if (!companyKey) { companyKey = await getDecryptedCompanyKey(secret.companyId); groupedKeys.set(secret.companyId, companyKey); }
    return mapSecretResponse(secret, decryptSecretPayload(secret, companyKey));
  }));
  return { secrets: items };
}

export async function getMyCompanySecret(actor: Actor, secretId: string, requestMeta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const secret = await assertCanAccessCompanySecret(actor, secretId);
  const fullSecret = await prisma.companySecret.findUnique({ where: { id: secret.id }, select: companySecretSelect });
  if (!fullSecret) throw new ApiError(404, 'Company secret not found.', 'COMPANY_SECRET_NOT_FOUND');
  const companyKey = await getDecryptedCompanyKey(fullSecret.companyId);
  const payload = decryptSecretPayload(fullSecret, companyKey);
  await createCompanySecretLog({ actor, companyId: fullSecret.companyId, companySecretId: fullSecret.id, action: AuditAction.VIEW, metadata: { source: 'me-detail' }, ipAddress: requestMeta?.ipAddress, userAgent: requestMeta?.userAgent });
  return { secret: mapSecretResponse(fullSecret, payload) };
}

export function mapPlatform(platform: 'MOBILE' | 'EXTENSION' | 'ADMIN_PANEL'): AuditPlatform {
  if (platform === 'EXTENSION') return AuditPlatform.CHROME_EXTENSION;
  if (platform === 'ADMIN_PANEL') return AuditPlatform.ADMIN_PANEL;
  return AuditPlatform.MOBILE;
}
