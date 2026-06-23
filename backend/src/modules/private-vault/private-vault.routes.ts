import { Router } from 'express';

import { requireAuth } from '../../middlewares/requireAuth';
import { validateBody } from '../../middlewares/validate';
import {
  changePrivateVaultMasterPasswordController,
  createPrivateSecretController,
  deletePrivateSecretController,
  getPrivateSecretController,
  getPrivateVaultStatusController,
  initPrivateVaultController,
  listPrivateSecretsController,
  resetPrivateVaultController,
  updatePrivateVaultSettingsController,
  updatePrivateSecretController
} from './private-vault.controller';
import {
  changePrivateVaultMasterPasswordSchema,
  createPrivateSecretSchema,
  initPrivateVaultSchema,
  updatePrivateVaultSettingsSchema,
  updatePrivateSecretSchema
} from './private-vault.validation';

const router = Router();

router.get('/me/private-vault/status', requireAuth, getPrivateVaultStatusController);
router.post('/me/private-vault/init', requireAuth, validateBody(initPrivateVaultSchema), initPrivateVaultController);
router.patch('/me/private-vault/settings', requireAuth, validateBody(updatePrivateVaultSettingsSchema), updatePrivateVaultSettingsController);
router.post('/me/private-vault/change-master-password', requireAuth, validateBody(changePrivateVaultMasterPasswordSchema), changePrivateVaultMasterPasswordController);
router.post('/me/private-secrets', requireAuth, validateBody(createPrivateSecretSchema), createPrivateSecretController);
router.get('/me/private-secrets', requireAuth, listPrivateSecretsController);
router.get('/me/private-secrets/:id', requireAuth, getPrivateSecretController);
router.patch('/me/private-secrets/:id', requireAuth, validateBody(updatePrivateSecretSchema), updatePrivateSecretController);
router.delete('/me/private-secrets/:id', requireAuth, deletePrivateSecretController);
router.post('/me/private-vault/reset', requireAuth, resetPrivateVaultController);

export default router;
