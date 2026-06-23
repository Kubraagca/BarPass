import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler';
import {
  createCompanySecretKeyForAdmin,
  testCompanyEncryption
} from './encryption.service';

function getRouteId(request: Request): string {
  const value = request.params.id;
  return Array.isArray(value) ? value[0] : value;
}

export const createCompanySecretKeyController = asyncHandler(
  async (request: Request, response: Response) => {
    const result = await createCompanySecretKeyForAdmin(request.auth!, getRouteId(request));
    response.status(201).json(result);
  }
);

export const encryptionTestController = asyncHandler(async (request: Request, response: Response) => {
  const result = await testCompanyEncryption(request.auth!, request.body);
  response.json(result);
});
