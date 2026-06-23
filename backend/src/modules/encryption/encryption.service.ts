import { randomBytes, createCipheriv, createDecipheriv, createHash } from 'crypto';

import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { ensureManagedCompany } from '../../utils/companyScope';

type EncryptionActor = NonNullable<Express.Request['auth']>;

export type AesGcmPayload = {
  iv: string;
  authTag: string;
  cipherText: string;
};

const AES_ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function toPayloadString(payload: AesGcmPayload): string {
  return JSON.stringify(payload);
}

function parsePayloadString(payload: string): AesGcmPayload {
  try {
    const parsed = JSON.parse(payload) as Partial<AesGcmPayload>;

    if (!parsed.iv || !parsed.authTag || !parsed.cipherText) {
      throw new Error('Missing fields');
    }

    return {
      iv: parsed.iv,
      authTag: parsed.authTag,
      cipherText: parsed.cipherText
    };
  } catch {
    throw new ApiError(400, 'Invalid encrypted payload format.', 'INVALID_ENCRYPTED_PAYLOAD');
  }
}

function deriveAesKey(value: string): Buffer {
  if (!value) {
    throw new ApiError(500, 'Encryption key material is missing.', 'ENCRYPTION_KEY_MISSING');
  }

  return createHash('sha256').update(value).digest();
}

export function generateRandomKey(): string {
  return randomBytes(32).toString('base64');
}

export function encryptWithKey(plainText: string, key: Buffer | string): string {
  if (plainText === null || plainText === undefined) {
    throw new ApiError(400, 'Text to encrypt is required.', 'PLAINTEXT_REQUIRED');
  }

  const normalizedKey = typeof key === 'string' ? Buffer.from(key, 'base64') : key;
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(AES_ALGORITHM, normalizedKey, iv);
  const cipherText = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return toPayloadString({
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    cipherText: cipherText.toString('base64')
  });
}

export function decryptWithKey(encryptedPayload: string, key: Buffer | string): string {
  if (!encryptedPayload) {
    throw new ApiError(400, 'Encrypted payload is required.', 'ENCRYPTED_PAYLOAD_REQUIRED');
  }

  const payload = parsePayloadString(encryptedPayload);
  const normalizedKey = typeof key === 'string' ? Buffer.from(key, 'base64') : key;

  try {
    const decipher = createDecipheriv(
      AES_ALGORITHM,
      normalizedKey,
      Buffer.from(payload.iv, 'base64')
    );

    decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));

    const plainText = Buffer.concat([
      decipher.update(Buffer.from(payload.cipherText, 'base64')),
      decipher.final()
    ]);

    return plainText.toString('utf8');
  } catch {
    throw new ApiError(400, 'Failed to decrypt payload.', 'DECRYPT_FAILED');
  }
}

export function encryptCompanyKey(companyKey: string): string {
  const masterKey = deriveAesKey(process.env.MASTER_SERVER_KEY ?? '');
  return encryptWithKey(companyKey, masterKey);
}

export function decryptCompanyKey(encryptedCompanyKey: string): string {
  const masterKey = deriveAesKey(process.env.MASTER_SERVER_KEY ?? '');
  return decryptWithKey(encryptedCompanyKey, masterKey);
}

export async function createCompanySecretKey(companyId: string): Promise<void> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true }
  });

  if (!company) {
    throw new ApiError(404, 'Company not found.', 'COMPANY_NOT_FOUND');
  }

  const existingKey = await prisma.companyEncryptionKey.findUnique({
    where: { companyId },
    select: { id: true }
  });

  if (existingKey) {
    throw new ApiError(400, 'Company secret key already exists.', 'COMPANY_KEY_ALREADY_EXISTS');
  }

  const companyKey = generateRandomKey();
  const encryptedCompanyKey = parsePayloadString(encryptCompanyKey(companyKey));

  await prisma.companyEncryptionKey.create({
    data: {
      companyId,
      encryptedKey: encryptedCompanyKey.cipherText,
      iv: encryptedCompanyKey.iv,
      authTag: encryptedCompanyKey.authTag,
      algorithm: 'AES-256-GCM',
      keyVersion: 1,
      wrappedByMasterKeyVersion: 1
    }
  });
}

export async function getDecryptedCompanyKey(companyId: string): Promise<string> {
  const companyKey = await prisma.companyEncryptionKey.findUnique({
    where: { companyId },
    select: {
      encryptedKey: true,
      iv: true,
      authTag: true
    }
  });

  if (!companyKey) {
    throw new ApiError(404, 'Company secret key not found.', 'COMPANY_KEY_NOT_FOUND');
  }

  return decryptCompanyKey(
    toPayloadString({
      iv: companyKey.iv,
      authTag: companyKey.authTag,
      cipherText: companyKey.encryptedKey
    })
  );
}

export async function createCompanySecretKeyForAdmin(actor: EncryptionActor, companyId: string) {
  ensureManagedCompany(actor, companyId);
  await createCompanySecretKey(companyId);

  return {
    message: 'Company secret key created successfully.'
  };
}

export async function testCompanyEncryption(
  actor: EncryptionActor,
  input: { companyId: string; text: string }
) {
  ensureManagedCompany(actor, input.companyId);

  const company = await prisma.company.findUnique({
    where: { id: input.companyId },
    select: { id: true }
  });

  if (!company) {
    throw new ApiError(404, 'Company not found.', 'COMPANY_NOT_FOUND');
  }

  const companyKey = await getDecryptedCompanyKey(input.companyId);
  const encrypted = encryptWithKey(input.text, companyKey);
  const decrypted = decryptWithKey(encrypted, companyKey);

  return {
    original: input.text,
    decrypted,
    success: input.text === decrypted
  };
}
