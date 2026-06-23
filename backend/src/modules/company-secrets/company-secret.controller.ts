import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler';
import {
  createCompanySecret,
  deleteCompanySecret,
  getAdminCompanySecret,
  getMyCompanySecret,
  grantCompanySecretPermission,
  listAdminCompanySecrets,
  listCompanySecretPermissions,
  listMyCompanySecrets,
  revokeCompanySecretPermission,
  updateCompanySecret
} from './company-secret.service';

function getRouteId(request: Request): string {
  const value = request.params.id;
  return Array.isArray(value) ? value[0] : value;
}

function getRouteUserId(request: Request): string {
  const value = request.params.userId;
  return Array.isArray(value) ? value[0] : value;
}

function requestMeta(request: Request) {
  return { ipAddress: request.ip, userAgent: request.get('user-agent') ?? null };
}

export const createCompanySecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await createCompanySecret(request.auth!, request.body, requestMeta(request));
  response.status(201).json(result);
});

export const listAdminCompanySecretsController = asyncHandler(async (request: Request, response: Response) => {
  const result = await listAdminCompanySecrets(request.auth!, request.query as never);
  response.json(result);
});

export const getAdminCompanySecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getAdminCompanySecret(request.auth!, getRouteId(request), requestMeta(request));
  response.json(result);
});

export const updateCompanySecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await updateCompanySecret(request.auth!, getRouteId(request), request.body, requestMeta(request));
  response.json(result);
});

export const deleteCompanySecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await deleteCompanySecret(request.auth!, getRouteId(request), requestMeta(request));
  response.json(result);
});

export const grantCompanySecretPermissionController = asyncHandler(async (request: Request, response: Response) => {
  const result = await grantCompanySecretPermission(request.auth!, getRouteId(request), request.body, requestMeta(request));
  response.json(result);
});

export const revokeCompanySecretPermissionController = asyncHandler(async (request: Request, response: Response) => {
  const result = await revokeCompanySecretPermission(request.auth!, getRouteId(request), getRouteUserId(request), requestMeta(request));
  response.json(result);
});

export const listCompanySecretPermissionsController = asyncHandler(async (request: Request, response: Response) => {
  const result = await listCompanySecretPermissions(request.auth!, getRouteId(request));
  response.json(result);
});

export const listMyCompanySecretsController = asyncHandler(async (request: Request, response: Response) => {
  const result = await listMyCompanySecrets(request.auth!);
  response.json(result);
});

export const getMyCompanySecretController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getMyCompanySecret(request.auth!, getRouteId(request), requestMeta(request));
  response.json(result);
});
