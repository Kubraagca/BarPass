import { AuditAction, AuditPlatform, Prisma, SecretType } from '@prisma/client';

import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import type {
  ChangePrivateVaultMasterPasswordInput,
  CreatePrivateSecretInput,
  InitPrivateVaultInput,
  UpdatePrivateVaultSettingsInput,
  UpdatePrivateSecretInput
} from './private-vault.validation';

type Actor = NonNullable<Express.Request['auth']>;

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

function mapVaultResponse(vault: Prisma.PersonalVaultGetPayload<{ select: typeof personalVaultSelect }>) {
  return {
    id: vault.id,
    userId: vault.userId,
    salt: vault.salt,
    kdfAlgorithm: vault.kdfAlgorithm,
    kdfParams: vault.kdfParams,
    version: vault.version,
    createdAt: vault.createdAt,
    updatedAt: vault.updatedAt
  };
}

function mapPrivateSecretResponse(secret: Prisma.PrivateSecretGetPayload<{ select: typeof privateSecretSelect }>) {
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
    createdAt: secret.createdAt,
    updatedAt: secret.updatedAt
  };
}

async function getVaultByUserId(userId: string) {
  return prisma.personalVault.findUnique({
    where: { userId },
    select: personalVaultSelect
  });
}

async function requireVault(userId: string) {
  const vault = await getVaultByUserId(userId);
  if (!vault) {
    throw new ApiError(400, 'Private vault is not initialized.', 'PRIVATE_VAULT_NOT_INITIALIZED');
  }
  return vault;
}

async function getOwnedPrivateSecret(userId: string, secretId: string) {
  const secret = await prisma.privateSecret.findFirst({
    where: {
      id: secretId,
      userId,
      deletedAt: null
    },
    select: privateSecretSelect
  });

  if (!secret) {
    throw new ApiError(404, 'Private secret not found.', 'PRIVATE_SECRET_NOT_FOUND');
  }

  return secret;
}

export async function getPrivateVaultStatus(actor: Actor) {
  const vault = await getVaultByUserId(actor.userId);

  return {
    hasVault: Boolean(vault),
    vault: vault ? mapVaultResponse(vault) : null
  };
}

export async function initPrivateVault(actor: Actor, input: InitPrivateVaultInput) {
  const existingVault = await getVaultByUserId(actor.userId);
  if (existingVault) {
    throw new ApiError(400, 'Private vault is already initialized.', 'PRIVATE_VAULT_ALREADY_INITIALIZED');
  }

  const vault = await prisma.personalVault.create({
    data: {
      userId: actor.userId,
      salt: input.salt,
      kdfAlgorithm: input.kdfAlgorithm,
      kdfParams: input.kdfParams as Prisma.InputJsonValue
    },
    select: personalVaultSelect
  });

  return {
    message: 'Private vault initialized successfully.',
    vault: mapVaultResponse(vault)
  };
}

export async function updatePrivateVaultSettings(
  actor: Actor,
  input: UpdatePrivateVaultSettingsInput
) {
  await requireVault(actor.userId);

  const vault = await prisma.personalVault.update({
    where: {
      userId: actor.userId
    },
    data: {
      salt: input.salt,
      kdfAlgorithm: input.kdfAlgorithm,
      kdfParams: input.kdfParams as Prisma.InputJsonValue,
      version: {
        increment: 1
      }
    },
    select: personalVaultSelect
  });

  return {
    message: 'Private vault settings updated successfully.',
    vault: mapVaultResponse(vault)
  };
}

export async function changePrivateVaultMasterPassword(
  actor: Actor,
  input: ChangePrivateVaultMasterPasswordInput
) {
  await requireVault(actor.userId);

  const secretIds = input.secretUpdates.map((item) => item.id);
  if (secretIds.length > 0) {
    const ownedSecrets = await prisma.privateSecret.findMany({
      where: {
        id: { in: secretIds },
        userId: actor.userId,
        deletedAt: null
      },
      select: {
        id: true
      }
    });

    if (ownedSecrets.length !== secretIds.length) {
      throw new ApiError(404, 'One or more private secrets were not found.', 'PRIVATE_SECRET_NOT_FOUND');
    }
  }

  const updateMap = new Map(input.secretUpdates.map((item) => [item.id, item]));

  const vault = await prisma.$transaction(async (tx) => {
    for (const secretId of secretIds) {
      const update = updateMap.get(secretId)!;
      await tx.privateSecret.update({
        where: { id: secretId },
        data: {
          encryptedUsername: update.encryptedUsername,
          encryptedPassword: update.encryptedPassword,
          encryptedNotes: update.encryptedNotes ?? null,
          version: {
            increment: 1
          }
        }
      });
    }

    return tx.personalVault.update({
      where: {
        userId: actor.userId
      },
      data: {
        salt: input.salt,
        kdfAlgorithm: input.kdfAlgorithm,
        kdfParams: input.kdfParams as Prisma.InputJsonValue,
        version: {
          increment: 1
        }
      },
      select: personalVaultSelect
    });
  });

  return {
    message: 'Private vault master password updated successfully.',
    vault: mapVaultResponse(vault)
  };
}

export async function createPrivateSecret(actor: Actor, input: CreatePrivateSecretInput) {
  await requireVault(actor.userId);

  const secret = await prisma.privateSecret.create({
    data: {
      userId: actor.userId,
      title: input.title,
      domain: input.domain ?? null,
      url: input.url ?? null,
      encryptedUsername: input.encryptedUsername,
      encryptedPassword: input.encryptedPassword,
      encryptedNotes: input.encryptedNotes ?? null,
      useInExtension: input.useInExtension,
      version: 1
    },
    select: privateSecretSelect
  });

  return {
    message: 'Private secret created successfully.',
    secret: mapPrivateSecretResponse(secret)
  };
}

export async function listPrivateSecrets(actor: Actor) {
  const secrets = await prisma.privateSecret.findMany({
    where: {
      userId: actor.userId,
      deletedAt: null
    },
    orderBy: {
      updatedAt: 'desc'
    },
    select: privateSecretSelect
  });

  return {
    secrets: secrets.map(mapPrivateSecretResponse)
  };
}

export async function getPrivateSecret(actor: Actor, secretId: string) {
  const secret = await getOwnedPrivateSecret(actor.userId, secretId);

  return {
    secret: mapPrivateSecretResponse(secret)
  };
}

export async function updatePrivateSecret(actor: Actor, secretId: string, input: UpdatePrivateSecretInput) {
  await requireVault(actor.userId);
  const secret = await getOwnedPrivateSecret(actor.userId, secretId);

  const updated = await prisma.privateSecret.update({
    where: { id: secret.id },
    data: {
      title: input.title ?? secret.title,
      domain: input.domain === undefined ? secret.domain : input.domain ?? null,
      url: input.url === undefined ? secret.url : input.url ?? null,
      encryptedUsername: input.encryptedUsername ?? secret.encryptedUsername,
      encryptedPassword: input.encryptedPassword ?? secret.encryptedPassword,
      encryptedNotes: input.encryptedNotes === undefined ? secret.encryptedNotes : input.encryptedNotes ?? null,
      useInExtension: input.useInExtension ?? secret.useInExtension,
      version: {
        increment: 1
      }
    },
    select: privateSecretSelect
  });

  return {
    message: 'Private secret updated successfully.',
    secret: mapPrivateSecretResponse(updated)
  };
}

export async function deletePrivateSecret(actor: Actor, secretId: string) {
  const secret = await getOwnedPrivateSecret(actor.userId, secretId);

  await prisma.privateSecret.update({
    where: { id: secret.id },
    data: {
      deletedAt: new Date(),
      version: {
        increment: 1
      }
    }
  });

  return {
    message: 'Private secret deleted successfully.'
  };
}

export async function resetPrivateVault(actor: Actor, requestMeta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const vault = await requireVault(actor.userId);

  await prisma.$transaction(async (tx) => {
    await tx.privateSecret.updateMany({
      where: {
        userId: actor.userId,
        deletedAt: null
      },
      data: {
        deletedAt: new Date(),
        version: {
          increment: 1
        }
      }
    });

    await tx.secretAccessLog.create({
      data: {
        companyId: actor.companyId ?? undefined,
        userId: actor.userId,
        privateSecretId: null,
        secretType: SecretType.PRIVATE,
        action: AuditAction.RESET_VAULT,
        platform: AuditPlatform.BACKEND_API,
        ipAddress: requestMeta?.ipAddress ?? undefined,
        userAgent: requestMeta?.userAgent ?? undefined,
        metadata: {
          vaultId: vault.id
        }
      }
    });

    await tx.personalVault.delete({
      where: {
        userId: actor.userId
      }
    });
  });

  return {
    message: 'Private vault reset successfully.'
  };
}
