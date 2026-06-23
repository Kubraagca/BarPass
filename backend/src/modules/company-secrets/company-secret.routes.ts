import { UserRole } from '@prisma/client';
import { Router } from 'express';

import { requireAuth } from '../../middlewares/requireAuth';
import { requireRole } from '../../middlewares/requireRole';
import { validateBody } from '../../middlewares/validate';
import { validateQuery } from '../../middlewares/validateQuery';
import {
  createCompanySecretController,
  deleteCompanySecretController,
  getAdminCompanySecretController,
  getMyCompanySecretController,
  grantCompanySecretPermissionController,
  listAdminCompanySecretsController,
  listCompanySecretPermissionsController,
  listMyCompanySecretsController,
  revokeCompanySecretPermissionController,
  updateCompanySecretController
} from './company-secret.controller';
import {
  createCompanySecretSchema,
  grantPermissionSchema,
  listAdminCompanySecretsQuerySchema,
  updateCompanySecretSchema
} from './company-secret.validation';

const router = Router();
const adminRoles = [UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN];

router.post('/admin/company-secrets', requireAuth, requireRole(adminRoles), validateBody(createCompanySecretSchema), createCompanySecretController);
router.get('/admin/company-secrets', requireAuth, requireRole(adminRoles), validateQuery(listAdminCompanySecretsQuerySchema), listAdminCompanySecretsController);
router.get('/admin/company-secrets/:id', requireAuth, requireRole(adminRoles), getAdminCompanySecretController);
router.patch('/admin/company-secrets/:id', requireAuth, requireRole(adminRoles), validateBody(updateCompanySecretSchema), updateCompanySecretController);
router.delete('/admin/company-secrets/:id', requireAuth, requireRole(adminRoles), deleteCompanySecretController);
router.post('/admin/company-secrets/:id/permissions', requireAuth, requireRole(adminRoles), validateBody(grantPermissionSchema), grantCompanySecretPermissionController);
router.delete('/admin/company-secrets/:id/permissions/:userId', requireAuth, requireRole(adminRoles), revokeCompanySecretPermissionController);
router.get('/admin/company-secrets/:id/permissions', requireAuth, requireRole(adminRoles), listCompanySecretPermissionsController);
router.get('/me/company-secrets', requireAuth, listMyCompanySecretsController);
router.get('/me/company-secrets/:id', requireAuth, getMyCompanySecretController);

export default router;
