import { Router } from 'express';
import { UserRole } from '@prisma/client';

import { requireAuth } from '../middlewares/requireAuth';
import { requireRole } from '../middlewares/requireRole';
import { validateBody } from '../middlewares/validate';
import { validateQuery } from '../middlewares/validateQuery';
import {
  approveCompanyApplicationController,
  approveUserController,
  createAdminUserController,
  disableUserController,
  getPendingUsersController,
  getUserDetailController,
  listCompanyApplicationsController,
  listUsersController,
  rejectCompanyApplicationController,
  rejectUserController,
  updateUserController
} from '../modules/admin-user/admin-user.controller';
import {
  createAdminUserSchema,
  listCompanyApplicationsQuerySchema,
  listUsersQuerySchema,
  rejectCompanyApplicationSchema,
  updateAdminUserSchema
} from '../modules/admin-user/admin-user.validation';

const router = Router();
const adminRoles = [UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN];

router.use(requireAuth, requireRole(adminRoles));

router.get('/pending-users', getPendingUsersController);
router.get('/company-applications', validateQuery(listCompanyApplicationsQuerySchema), listCompanyApplicationsController);
router.post('/company-applications/:id/approve', approveCompanyApplicationController);
router.post('/company-applications/:id/reject', validateBody(rejectCompanyApplicationSchema), rejectCompanyApplicationController);
router.post('/users/:id/approve', approveUserController);
router.post('/users/:id/reject', rejectUserController);
router.post('/users', validateBody(createAdminUserSchema), createAdminUserController);
router.get('/users', validateQuery(listUsersQuerySchema), listUsersController);
router.get('/users/:id', getUserDetailController);
router.patch('/users/:id', validateBody(updateAdminUserSchema), updateUserController);
router.post('/users/:id/disable', disableUserController);

export default router;
