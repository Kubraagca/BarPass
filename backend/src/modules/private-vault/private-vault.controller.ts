import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler';
import {
  changePrivateVaultMasterPassword,
  createPrivateSecret,
  deletePrivateSecret,
  getPrivateSecret,
  getPrivateVaultStatus,
  initPrivateVault,
  listPrivateSecrets,
  resetPrivateVault,
  updatePrivateVaultSettings,
  updatePrivateSecret
} from './private-vault.service';

function getRouteId(request: Request): string {
  const value = request.params.id;
  return Array.isArray(value) ? value[0] : value;
}

function requestMeta(request: Request) {
  return {
    ipAddress: request.ip,
    userAgent: request.get('user-agent') ?? null
  };
}

export const getPrivateVaultStatusController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getPrivateVaultStatus(request.auth!);
  response.json(result);
});

export const initPrivateVaultController = asyncHandler(async (request: Request, response: Response) => {
  const result = await initPrivateVault(request.auth!, request.body);
  response.status(201).json(result);
});

export const updatePrivateVaultSettingsController = asyncHandler(
  async (request: Request, response: Response) => {
    const result = await updatePrivateVaultSettings(request.auth!, request.body);
    response.json(result);
  }
);

export const changePrivateVaultMasterPasswordController = asyncHandler(
  async (request: Request, response: Response) => {
    const result = await changePrivateVaultMasterPassword(request.auth!, request.body);
    response.json(result);
  }
);

export const createPrivateSecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await createPrivateSecret(request.auth!, request.body);
  response.status(201).json(result);
});

export const listPrivateSecretsController = asyncHandler(async (request: Request, response: Response) => {
  const result = await listPrivateSecrets(request.auth!);
  response.json(result);
});

export const getPrivateSecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getPrivateSecret(request.auth!, getRouteId(request));
  response.json(result);
});

export const updatePrivateSecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await updatePrivateSecret(request.auth!, getRouteId(request), request.body);
  response.json(result);
});

export const deletePrivateSecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await deletePrivateSecret(request.auth!, getRouteId(request));
  response.json(result);
});

export const resetPrivateVaultController = asyncHandler(async (request: Request, response: Response) => {
  const result = await resetPrivateVault(request.auth!, requestMeta(request));
  response.json(result);
});
