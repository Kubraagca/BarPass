import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler';
import { syncExtension, syncMobile } from './sync.service';

export const syncMobileController = asyncHandler(async (request: Request, response: Response) => {
  const result = await syncMobile(request.auth!, request.query as never);
  response.json(result);
});

export const syncExtensionController = asyncHandler(async (request: Request, response: Response) => {
  const result = await syncExtension(request.auth!, request.query as never);
  response.json(result);
});
