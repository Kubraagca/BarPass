import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler';
import {
  changePassword,
  createCompanyApplication,
  firstLoginChangePassword,
  getRegistrationOptions,
  login,
  logout,
  refresh,
  register
} from './auth.service';

export const registerController = asyncHandler(async (request: Request, response: Response) => {
  const result = await register(request.body);
  response.status(201).json(result);
});

export const registrationOptionsController = asyncHandler(
  async (_request: Request, response: Response) => {
    const result = await getRegistrationOptions();
    response.json(result);
  }
);

export const companyApplicationController = asyncHandler(
  async (request: Request, response: Response) => {
    const result = await createCompanyApplication(request.body);
    response.status(201).json(result);
  }
);

export const loginController = asyncHandler(async (request: Request, response: Response) => {
  const result = await login(request.body);
  response.json(result);
});

export const refreshController = asyncHandler(async (request: Request, response: Response) => {
  const result = await refresh(request.body);
  response.json(result);
});

export const logoutController = asyncHandler(async (request: Request, response: Response) => {
  const result = await logout(request.auth!.userId, request.body);
  response.json(result);
});

export const changePasswordController = asyncHandler(
  async (request: Request, response: Response) => {
    const result = await changePassword(request.auth!.userId, request.body);
    response.json(result);
  }
);

export const firstLoginChangePasswordController = asyncHandler(
  async (request: Request, response: Response) => {
    const result = await firstLoginChangePassword(request.auth!.userId, request.body);
    response.json(result);
  }
);
