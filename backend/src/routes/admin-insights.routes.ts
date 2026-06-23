import { Router } from 'express';
import { UserRole } from '@prisma/client';

import { requireAuth } from '../middlewares/requireAuth';
import { requireRole } from '../middlewares/requireRole';
import { validateQuery } from '../middlewares/validateQuery';
import {
  getAccessLogsController,
  getCompaniesSummaryController,
  getDashboardStatsController
} from '../modules/admin-insights/admin-insights.controller';
import { accessLogsQuerySchema, dashboardStatsQuerySchema } from '../modules/admin-insights/admin-insights.validation';

const router = Router();
const adminRoles = [UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN];

router.use(requireAuth, requireRole(adminRoles));

router.get('/dashboard/stats', validateQuery(dashboardStatsQuerySchema), getDashboardStatsController);
router.get('/companies', getCompaniesSummaryController);
router.get('/access-logs', validateQuery(accessLogsQuerySchema), getAccessLogsController);

export default router;
