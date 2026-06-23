import { VaultKdfAlgorithm } from '@prisma/client';
import { z } from 'zod';

const urlField = z.string().trim().url('url must be a valid URL.').optional().nullable();
const domainField = z.string().trim().min(1, 'domain cannot be empty.').optional().nullable();

export const initPrivateVaultSchema = z.object({
  salt: z.string().trim().min(1, 'salt is required.'),
  kdfAlgorithm: z.nativeEnum(VaultKdfAlgorithm).default(VaultKdfAlgorithm.ARGON2ID),
  kdfParams: z.record(z.unknown()).default({})
});

export const updatePrivateVaultSettingsSchema = z.object({
  salt: z.string().trim().min(1, 'salt is required.'),
  kdfAlgorithm: z.nativeEnum(VaultKdfAlgorithm).default(VaultKdfAlgorithm.ARGON2ID),
  kdfParams: z.record(z.unknown()).default({})
});

export const changePrivateVaultMasterPasswordSchema = z.object({
  salt: z.string().trim().min(1, 'salt is required.'),
  kdfAlgorithm: z.nativeEnum(VaultKdfAlgorithm).default(VaultKdfAlgorithm.ARGON2ID),
  kdfParams: z.record(z.unknown()).default({}),
  secretUpdates: z.array(
    z.object({
      id: z.string().trim().min(1, 'id is required.'),
      encryptedUsername: z.string().min(1, 'encryptedUsername is required.'),
      encryptedPassword: z.string().min(1, 'encryptedPassword is required.'),
      encryptedNotes: z.string().optional().nullable()
    })
  )
});

export const createPrivateSecretSchema = z
  .object({
    title: z.string().trim().min(1, 'title is required.'),
    domain: domainField,
    url: urlField,
    encryptedUsername: z.string().min(1, 'encryptedUsername is required.'),
    encryptedPassword: z.string().min(1, 'encryptedPassword is required.'),
    encryptedNotes: z.string().optional().nullable(),
    useInExtension: z.boolean().default(false)
  })
  .superRefine((value, ctx) => {
    if (value.useInExtension && !value.domain && !value.url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['useInExtension'],
        message: 'domain or url is required when useInExtension is true.'
      });
    }
  });

export const updatePrivateSecretSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    domain: domainField,
    url: urlField,
    encryptedUsername: z.string().min(1).optional(),
    encryptedPassword: z.string().min(1).optional(),
    encryptedNotes: z.string().optional().nullable(),
    useInExtension: z.boolean().optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided.'
  })
  .superRefine((value, ctx) => {
    if (value.useInExtension === true && !value.domain && !value.url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['useInExtension'],
        message: 'domain or url is required when useInExtension is true.'
      });
    }
  });

export type InitPrivateVaultInput = z.infer<typeof initPrivateVaultSchema>;
export type UpdatePrivateVaultSettingsInput = z.infer<typeof updatePrivateVaultSettingsSchema>;
export type ChangePrivateVaultMasterPasswordInput = z.infer<typeof changePrivateVaultMasterPasswordSchema>;
export type CreatePrivateSecretInput = z.infer<typeof createPrivateSecretSchema>;
export type UpdatePrivateSecretInput = z.infer<typeof updatePrivateSecretSchema>;
