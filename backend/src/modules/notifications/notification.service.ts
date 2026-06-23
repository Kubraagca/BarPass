import {
  NotificationDeliveryStatus,
  NotificationProvider,
  NotificationType,
  Prisma
} from '@prisma/client';
import type { messaging } from 'firebase-admin';

import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { getFirebaseMessaging } from './firebase-admin';
import type {
  RegisterNotificationDeviceInput,
  SendTestNotificationInput
} from './notification.validation';

type Actor = NonNullable<Express.Request['auth']>;

const notificationDeviceSelect = {
  id: true,
  userId: true,
  token: true,
  platform: true,
  deviceName: true,
  appVersion: true,
  isActive: true,
  lastSeenAt: true,
  createdAt: true,
  updatedAt: true
} satisfies Prisma.NotificationDeviceSelect;

function mapDevice(device: Prisma.NotificationDeviceGetPayload<{ select: typeof notificationDeviceSelect }>) {
  return {
    id: device.id,
    userId: device.userId,
    tokenPreview: `${device.token.slice(0, 12)}...`,
    platform: device.platform,
    deviceName: device.deviceName,
    appVersion: device.appVersion,
    isActive: device.isActive,
    lastSeenAt: device.lastSeenAt,
    createdAt: device.createdAt,
    updatedAt: device.updatedAt
  };
}

async function performMockSend(input: {
  deliveryId: string;
  token: string;
  title: string;
  body: string;
  data?: Prisma.InputJsonValue;
}) {
  return {
    ok: true,
    provider: NotificationProvider.MOCK,
    response: {
      mocked: true,
      deliveryId: input.deliveryId,
      tokenPreview: `${input.token.slice(0, 12)}...`,
      title: input.title,
      body: input.body,
      data: input.data ?? null
    } satisfies Prisma.InputJsonValue
  };
}

async function sendViaProvider(input: {
  deliveryId: string;
  token: string;
  title: string;
  body: string;
  data?: Prisma.InputJsonValue;
}) {
  if (env.NOTIFICATION_PROVIDER === 'FCM') {
    try {
      const message: messaging.Message = {
        token: input.token,
        notification: {
          title: input.title,
          body: input.body
        },
        data:
          input.data && typeof input.data === 'object' && !Array.isArray(input.data)
            ? Object.fromEntries(
                Object.entries(input.data as Record<string, unknown>).map(([key, value]) => [key, String(value ?? '')])
              )
            : undefined,
        android: {
          priority: 'high',
          notification: {
            channelId: 'Vaultora_default'
          }
        }
      };

      const providerMessageId = await getFirebaseMessaging().send(message);
      return {
        ok: true,
        provider: NotificationProvider.FCM,
        response: {
          providerMessageId,
          deliveryId: input.deliveryId
        } satisfies Prisma.InputJsonValue
      };
    } catch (error) {
      return {
        ok: false,
        provider: NotificationProvider.FCM,
        failureReason: error instanceof Error ? error.message : 'FCM provider failed.'
      };
    }
  }

  return performMockSend(input);
}

export async function sendNotificationToUser(input: {
  userId: string;
  companyId?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  data?: Prisma.InputJsonValue;
}) {
  const devices = await prisma.notificationDevice.findMany({
    where: {
      userId: input.userId,
      isActive: true
    },
    select: notificationDeviceSelect
  });

  if (devices.length === 0) {
    return {
      deliveredCount: 0,
      provider: env.NOTIFICATION_PROVIDER,
      skipped: true
    };
  }

  let deliveredCount = 0;
  const failures: Array<{
    deviceId: string;
    tokenPreview: string;
    reason: string;
  }> = [];

  for (const device of devices) {
    const delivery = await prisma.notificationDelivery.create({
      data: {
        userId: input.userId,
        companyId: input.companyId ?? undefined,
        deviceId: device.id,
        type: input.type,
        provider: env.NOTIFICATION_PROVIDER === 'FCM' ? NotificationProvider.FCM : NotificationProvider.MOCK,
        status: NotificationDeliveryStatus.PENDING,
        title: input.title,
        body: input.body,
        data: input.data
      }
    });

    const result = await sendViaProvider({
      deliveryId: delivery.id,
      token: device.token,
      title: input.title,
      body: input.body,
      data: input.data
    });

    if (result.ok) {
      deliveredCount += 1;
      await prisma.notificationDelivery.update({
        where: { id: delivery.id },
        data: {
          status: NotificationDeliveryStatus.SENT,
          sentAt: new Date(),
          providerResponse: 'response' in result ? result.response : undefined
        }
      });
    } else {
      const failureReason = ('failureReason' in result ? result.failureReason : undefined) ?? 'Notification provider failed.';
      await prisma.notificationDelivery.update({
        where: { id: delivery.id },
        data: {
          status: NotificationDeliveryStatus.FAILED,
          failureReason
        }
      });
      failures.push({
        deviceId: device.id,
        tokenPreview: `${device.token.slice(0, 12)}...`,
        reason: failureReason
      });
    }
  }

  return {
    deliveredCount,
    provider: env.NOTIFICATION_PROVIDER,
    attemptedCount: devices.length,
    failures
  };
}

export async function notifyUserApproved(userId: string, companyId?: string | null) {
  return sendNotificationToUser({
    userId,
    companyId,
    type: NotificationType.USER_APPROVED,
    title: 'Hesabınız onaylandı',
    body: 'Yönetici hesabınızı onayladı. Artık giriş yapabilirsiniz.',
    data: { event: 'USER_APPROVED' }
  });
}

export async function notifyCompanySecretUpdated(input: {
  userIds: string[];
  companyId?: string | null;
  secretId: string;
  title: string;
}) {
  return Promise.all(
    input.userIds.map((userId) =>
      sendNotificationToUser({
        userId,
        companyId: input.companyId,
        type: NotificationType.COMPANY_SECRET_UPDATED,
        title: 'Şirket şifresi güncellendi',
        body: `${input.title} kaydı güncellendi.`,
        data: {
          event: 'COMPANY_SECRET_UPDATED',
          secretId: input.secretId
        }
      })
    )
  );
}

export async function notifyCompanySecretPermissionGranted(input: {
  userId: string;
  companyId?: string | null;
  secretId: string;
  title: string;
}) {
  return sendNotificationToUser({
    userId: input.userId,
    companyId: input.companyId,
    type: NotificationType.COMPANY_SECRET_PERMISSION_GRANTED,
    title: 'Yeni şirket şifresi erişimi',
    body: `${input.title} kaydına erişim izni verildi.`,
    data: {
      event: 'COMPANY_SECRET_PERMISSION_GRANTED',
      secretId: input.secretId
    }
  });
}

export async function notifyCompanySecretPermissionRevoked(input: {
  userId: string;
  companyId?: string | null;
  secretId: string;
  title: string;
}) {
  return sendNotificationToUser({
    userId: input.userId,
    companyId: input.companyId,
    type: NotificationType.COMPANY_SECRET_PERMISSION_REVOKED,
    title: 'Şirket şifresi erişimi kaldırıldı',
    body: `${input.title} kaydına erişim izniniz kaldırıldı.`,
    data: {
      event: 'COMPANY_SECRET_PERMISSION_REVOKED',
      secretId: input.secretId
    }
  });
}

export async function registerNotificationDevice(actor: Actor, input: RegisterNotificationDeviceInput) {
  const device = await prisma.notificationDevice.upsert({
    where: {
      token: input.token
    },
    update: {
      userId: actor.userId,
      platform: input.platform,
      deviceName: input.deviceName ?? null,
      appVersion: input.appVersion ?? null,
      isActive: true,
      lastSeenAt: new Date()
    },
    create: {
      userId: actor.userId,
      token: input.token,
      platform: input.platform,
      deviceName: input.deviceName ?? null,
      appVersion: input.appVersion ?? null,
      isActive: true,
      lastSeenAt: new Date()
    },
    select: notificationDeviceSelect
  });

  return {
    message: 'Notification device registered successfully.',
    device: mapDevice(device)
  };
}

export async function listNotificationDevices(actor: Actor) {
  const devices = await prisma.notificationDevice.findMany({
    where: {
      userId: actor.userId
    },
    orderBy: {
      updatedAt: 'desc'
    },
    select: notificationDeviceSelect
  });

  return {
    devices: devices.map(mapDevice)
  };
}

export async function removeNotificationDevice(actor: Actor, deviceId: string) {
  const device = await prisma.notificationDevice.findFirst({
    where: {
      id: deviceId,
      userId: actor.userId
    },
    select: {
      id: true
    }
  });

  if (!device) {
    throw new ApiError(404, 'Notification device not found.', 'NOTIFICATION_DEVICE_NOT_FOUND');
  }

  await prisma.notificationDevice.update({
    where: {
      id: device.id
    },
    data: {
      isActive: false
    }
  });

  return {
    message: 'Notification device removed successfully.'
  };
}

export async function sendTestNotification(actor: Actor, input: SendTestNotificationInput) {
  const result = await sendNotificationToUser({
    userId: actor.userId,
    companyId: actor.companyId,
    type: NotificationType.TEST,
    title: input.title,
    body: input.body,
    data: {
      event: 'TEST'
    }
  });

  return {
    message: 'Test notification processed.',
    result
  };
}
