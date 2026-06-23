import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler';
import {
  approveCompanyApplication,
  approveUser,
  createAdminUser,
  disableUser,
  getPendingUsers,
  listCompanyApplications,
  getUserDetail,
  listUsers,
  rejectCompanyApplication,
  rejectUser,
  updateUser
} from './admin-user.service';

function getRouteId(request: Request): string {
  const value = request.params.id;
  return Array.isArray(value) ? value[0] : value;
}

export const getPendingUsersController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getPendingUsers(request.auth!);
  response.json(result);
});

export const listCompanyApplicationsController = asyncHandler(async (request: Request, response: Response) => {
  const result = await listCompanyApplications(request.auth!, request.query as never);
  response.json(result);
});

export const approveCompanyApplicationController = asyncHandler(async (request: Request, response: Response) => {
  const result = await approveCompanyApplication(request.auth!, getRouteId(request));
  response.json(result);
});

export const rejectCompanyApplicationController = asyncHandler(async (request: Request, response: Response) => {
  const result = await rejectCompanyApplication(request.auth!, getRouteId(request), request.body);
  response.json(result);
});

export const approveUserController = asyncHandler(async (request: Request, response: Response) => {
  const result = await approveUser(request.auth!, getRouteId(request));
  response.json(result);
});

export const rejectUserController = asyncHandler(async (request: Request, response: Response) => {
  const result = await rejectUser(request.auth!, getRouteId(request));
  response.json(result);
});

export const createAdminUserController = asyncHandler(async (request: Request, response: Response) => {
  const result = await createAdminUser(request.auth!, request.body);
  response.status(201).json(result);
});

export const listUsersController = asyncHandler(async (request: Request, response: Response) => {
  const result = await listUsers(request.auth!, request.query as never);
  response.json(result);
});

export const getUserDetailController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getUserDetail(request.auth!, getRouteId(request));
  response.json(result);
});

export const updateUserController = asyncHandler(async (request: Request, response: Response) => {
  const result = await updateUser(request.auth!, getRouteId(request), request.body);
  response.json(result);
});

export const disableUserController = asyncHandler(async (request: Request, response: Response) => {
  const result = await disableUser(request.auth!, getRouteId(request));
  response.json(result);
});
