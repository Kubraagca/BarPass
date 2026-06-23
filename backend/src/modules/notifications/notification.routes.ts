import { Router } from 'express';

import { requireAuth } from '../../middlewares/requireAuth';
import { validateBody } from '../../middlewares/validate';
import {
  listNotificationDevicesController,
  registerNotificationDeviceController,
  removeNotificationDeviceController,
  sendTestNotificationController
} from './notification.controller';
import {
  registerNotificationDeviceSchema,
  sendTestNotificationSchema
} from './notification.validation';

const router = Router();

router.get('/me/notification-devices', requireAuth, listNotificationDevicesController);
router.post('/me/notification-devices', requireAuth, validateBody(registerNotificationDeviceSchema), registerNotificationDeviceController);
router.delete('/me/notification-devices/:id', requireAuth, removeNotificationDeviceController);
router.post('/me/notifications/test', requireAuth, validateBody(sendTestNotificationSchema), sendTestNotificationController);

export default router;
