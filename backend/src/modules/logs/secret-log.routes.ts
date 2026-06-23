import { AuditAction } from '@prisma/client';
import { Router } from 'express';

import { requireAuth } from '../../middlewares/requireAuth';
import { validateBody } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { mapPlatform } from '../company-secrets/company-secret.service';
import { secretActionLogSchema } from '../company-secrets/company-secret.validation';
import {
  assertCanAccessCompanySecret,
  assertCanAccessPrivateSecret,
  createCompanySecretLog,
  createPrivateSecretLog
} from './secret-log.service';

const router = Router();

router.post(
  '/secret-action',
  requireAuth,
  validateBody(secretActionLogSchema),
  asyncHandler(async (request, response) => {
    const body = request.body;

    if (body.secretType === 'PRIVATE') {
      const secret = await assertCanAccessPrivateSecret(request.auth!, body.secretId);

      await createPrivateSecretLog({
        actor: request.auth!,
        privateSecretId: secret.id,
        action: body.action as AuditAction,
        platform: mapPlatform(body.platform),
        ipAddress: request.ip,
        userAgent: request.get('user-agent') ?? null
      });

      response.status(201).json({
        message: 'Secret action logged successfully.'
      });
      return;
    }

    const secret = await assertCanAccessCompanySecret(request.auth!, body.secretId);

    await createCompanySecretLog({
      actor: request.auth!,
      companyId: secret.companyId,
      companySecretId: secret.id,
      action: body.action as AuditAction,
      platform: mapPlatform(body.platform),
      ipAddress: request.ip,
      userAgent: request.get('user-agent') ?? null
    });

    response.status(201).json({
      message: 'Secret action logged successfully.'
    });
  })
);

export default router;
