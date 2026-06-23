import { DevicePlatform } from '@prisma/client';
import { z } from 'zod';

export const registerNotificationDeviceSchema = z.object({
  token: z.string().trim().min(1, 'token is required.'),
  platform: z.nativeEnum(DevicePlatform),
  deviceName: z.string().trim().min(1).max(191).optional().nullable(),
  appVersion: z.string().trim().min(1).max(50).optional().nullable()
});

export const sendTestNotificationSchema = z.object({
  title: z.string().trim().min(1, 'title is required.').max(191),
  body: z.string().trim().min(1, 'body is required.').max(512)
});

export type RegisterNotificationDeviceInput = z.infer<typeof registerNotificationDeviceSchema>;
export type SendTestNotificationInput = z.infer<typeof sendTestNotificationSchema>;
