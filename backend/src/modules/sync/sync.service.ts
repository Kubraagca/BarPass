import { Prisma, UserRole } from '@prisma/client';

import { prisma } from '../../config/prisma';
import { decryptWithKey, getDecryptedCompanyKey } from '../encryption/encryption.service';
import type { SyncQuery } from './sync.validation';

type Actor = NonNullable<Express.Request['auth']>;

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

const privateSecretSelect = {
  id: true,
  userId: true,
  title: true,
  domain: true,
  url: true,
  encryptedUsername: true,
  encryptedPassword: true,
  encryptedNotes: true,
  useInExtension: true,
  version: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true
} satisfies Prisma.PrivateSecretSelect;

const personalVaultSelect = {
  id: true,
  userId: true,
  salt: true,
  kdfAlgorithm: true,
  kdfParams: true,
  version: true,
  createdAt: true,
  updatedAt: true
} satisfies Prisma.PersonalVaultSelect;

type CompanySecretRecord = Prisma.CompanySecretGetPayload<{ select: typeof companySecretSelect }>;

function decryptCompanySecret(secret: CompanySecretRecord, companyKey: string) {
  const decrypted = decryptWithKey(
    JSON.stringify({
      iv: secret.iv,
      authTag: secret.authTag,
      cipherText: secret.encryptedPayload
    }),
    companyKey
  );

  const payload = JSON.parse(decrypted) as {
    username: string;
    password: string;
    notes: string | null;
  };

  return {
    id: secret.id,
    companyId: secret.companyId,
    title: secret.title,
    username: payload.username,
    password: payload.password,
    notes: payload.notes,
    url: secret.url,
    domain: secret.domain,
    useInExtension: secret.useInExtension,
    version: secret.version,
    keyVersion: secret.keyVersion,
    deletedAt: secret.deletedAt,
    createdAt: secret.createdAt,
    updatedAt: secret.updatedAt
  };
}

function mapPrivateSecret(secret: Prisma.PrivateSecretGetPayload<{ select: typeof privateSecretSelect }>) {
  return {
    id: secret.id,
    userId: secret.userId,
    title: secret.title,
    domain: secret.domain,
    url: secret.url,
    encryptedUsername: secret.encryptedUsername,
    encryptedPassword: secret.encryptedPassword,
    encryptedNotes: secret.encryptedNotes,
    useInExtension: secret.useInExtension,
    version: secret.version,
    deletedAt: secret.deletedAt,
    createdAt: secret.createdAt,
    updatedAt: secret.updatedAt
  };
}

function mapPersonalVault(vault: Prisma.PersonalVaultGetPayload<{ select: typeof personalVaultSelect }> | null) {
  if (!vault) {
    return {
      hasVault: false,
      vault: null
    };
  }

  return {
    hasVault: true,
    vault: {
      id: vault.id,
      userId: vault.userId,
      salt: vault.salt,
      kdfAlgorithm: vault.kdfAlgorithm,
      kdfParams: vault.kdfParams,
      version: vault.version,
      createdAt: vault.createdAt,
      updatedAt: vault.updatedAt
    }
  };
}

async function getAccessibleCompanySecrets(actor: Actor, extensionOnly: boolean) {
  const where: Prisma.CompanySecretWhereInput = {
    deletedAt: null
  };

  if (actor.role === UserRole.COMPANY_ADMIN) {
    where.companyId = actor.companyId ?? undefined;
  } else if (actor.role === UserRole.EMPLOYEE) {
    where.OR = [
      {
        permissions: {
          some: {
            userId: actor.userId,
            isActive: true
          }
        }
      },
      {
        departmentPermissions: {
          some: {
            departmentId: actor.departmentId ?? '',
            isActive: true
          }
        }
      }
    ];
  }

  if (extensionOnly) {
    where.useInExtension = true;
    where.domain = {
      not: null
    };
  }

  const secrets = await prisma.companySecret.findMany({
    where,
    orderBy: {
      updatedAt: 'desc'
    },
    select: companySecretSelect
  });

  const keyCache = new Map<string, string>();

  return Promise.all(
    secrets.map(async (secret) => {
      let companyKey = keyCache.get(secret.companyId);

      if (!companyKey) {
        companyKey = await getDecryptedCompanyKey(secret.companyId);
        keyCache.set(secret.companyId, companyKey);
      }

      return decryptCompanySecret(secret, companyKey);
    })
  );
}

async function getPrivateSecrets(actor: Actor, extensionOnly: boolean) {
  const where: Prisma.PrivateSecretWhereInput = {
    userId: actor.userId,
    deletedAt: null
  };

  if (extensionOnly) {
    where.useInExtension = true;
    where.OR = [
      {
        domain: {
          not: null
        }
      },
      {
        url: {
          not: null
        }
      }
    ];
  }

  const secrets = await prisma.privateSecret.findMany({
    where,
    orderBy: {
      updatedAt: 'desc'
    },
    select: privateSecretSelect
  });

  return secrets.map(mapPrivateSecret);
}

async function getCommonSyncData(actor: Actor, extensionOnly: boolean) {
  const [companySecrets, privateSecrets, personalVault] = await Promise.all([
    getAccessibleCompanySecrets(actor, extensionOnly),
    getPrivateSecrets(actor, extensionOnly),
    prisma.personalVault.findUnique({
      where: { userId: actor.userId },
      select: personalVaultSelect
    })
  ]);

  return {
    companySecrets,
    privateSecrets,
    privateVault: mapPersonalVault(personalVault),
    user: {
      id: actor.userId,
      companyId: actor.companyId,
      departmentId: actor.departmentId,
      role: actor.role,
      status: actor.status
    }
  };
}

export async function syncMobile(actor: Actor, _query: SyncQuery) {
  const data = await getCommonSyncData(actor, false);

  return {
    status: 'ok',
    platform: 'mobile',
    syncedAt: new Date().toISOString(),
    ...data
  };
}

export async function syncExtension(actor: Actor, _query: SyncQuery) {
  const data = await getCommonSyncData(actor, true);

  return {
    status: 'ok',
    platform: 'extension',
    syncedAt: new Date().toISOString(),
    ...data
  };
}
