import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler';
import { getAccessLogs, getCompaniesSummary, getDashboardStats } from './admin-insights.service';

export const getDashboardStatsController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getDashboardStats(request.auth!, request.query as never);
  response.json(result);
});

export const getAccessLogsController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getAccessLogs(request.auth!, request.query as never);
  response.json(result);
});

export const getCompaniesSummaryController = asyncHandler(async (request: Request, response: Response) => {
  const result = await getCompaniesSummary(request.auth!);
  response.json(result);
});
