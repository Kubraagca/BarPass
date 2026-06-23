import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler';
import {
  listNotificationDevices,
  registerNotificationDevice,
  removeNotificationDevice,
  sendTestNotification
} from './notification.service';

function getRouteId(request: Request): string {
  const value = request.params.id;
  return Array.isArray(value) ? value[0] : value;
}

export const registerNotificationDeviceController = asyncHandler(async (request: Request, response: Response) => {
  const result = await registerNotificationDevice(request.auth!, request.body);
  response.status(201).json(result);
});

export const listNotificationDevicesController = asyncHandler(async (request: Request, response: Response) => {
  const result = await listNotificationDevices(request.auth!);
  response.json(result);
});

export const removeNotificationDeviceController = asyncHandler(async (request: Request, response: Response) => {
  const result = await removeNotificationDevice(request.auth!, getRouteId(request));
  response.json(result);
});

export const sendTestNotificationController = asyncHandler(async (request: Request, response: Response) => {
  const result = await sendTestNotification(request.auth!, request.body);
  response.json(result);
});
