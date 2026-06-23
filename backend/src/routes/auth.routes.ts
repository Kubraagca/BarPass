import { Router } from 'express';

import { authenticate } from '../middlewares/authenticate';
import { validateBody } from '../middlewares/validate';
import {
  changePasswordController,
  companyApplicationController,
  firstLoginChangePasswordController,
  loginController,
  logoutController,
  registrationOptionsController,
  refreshController,
  registerController
} from '../modules/auth/auth.controller';
import {
  changePasswordSchema,
  companyApplicationSchema,
  firstLoginChangePasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema
} from '../modules/auth/auth.validation';

const router = Router();

router.get('/registration-options', registrationOptionsController);
router.post('/register', validateBody(registerSchema), registerController);
router.post('/company-applications', validateBody(companyApplicationSchema), companyApplicationController);
router.post('/login', validateBody(loginSchema), loginController);
router.post('/refresh', validateBody(refreshSchema), refreshController);
router.post('/logout', authenticate, validateBody(logoutSchema), logoutController);
router.post(
  '/change-password',
  authenticate,
  validateBody(changePasswordSchema),
  changePasswordController
);
router.post(
  '/first-login-change-password',
  authenticate,
  validateBody(firstLoginChangePasswordSchema),
  firstLoginChangePasswordController
);

export default router;
