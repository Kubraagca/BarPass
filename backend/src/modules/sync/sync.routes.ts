import { Router } from 'express';

import { requireAuth } from '../../middlewares/requireAuth';
import { validateQuery } from '../../middlewares/validateQuery';
import { syncExtensionController, syncMobileController } from './sync.controller';
import { syncQuerySchema } from './sync.validation';

const router = Router();

router.get('/sync/mobile', requireAuth, validateQuery(syncQuerySchema), syncMobileController);
router.get('/sync/extension', requireAuth, validateQuery(syncQuerySchema), syncExtensionController);

export default router;
