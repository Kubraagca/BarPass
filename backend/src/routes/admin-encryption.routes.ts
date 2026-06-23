import { Router } from 'express';
import { UserRole } from '@prisma/client';

import { requireAuth } from '../middlewares/requireAuth';
import { requireRole } from '../middlewares/requireRole';
import { validateBody } from '../middlewares/validate';
import {
  createCompanySecretKeyController,
  encryptionTestController
} from '../modules/encryption/encryption.controller';
import { encryptionTestSchema } from '../modules/encryption/encryption.validation';

const router = Router();
const adminRoles = [UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN];

router.use(requireAuth, requireRole(adminRoles));

router.post('/companies/:id/create-secret-key', createCompanySecretKeyController);
router.post('/encryption/test', validateBody(encryptionTestSchema), encryptionTestController);

export default router;
