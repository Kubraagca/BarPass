import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { errorHandler } from './middlewares/errorHandler';
import { notFoundHandler } from './middlewares/notFoundHandler';
import authRoutes from './routes/auth.routes';
import adminUserRoutes from './routes/admin-user.routes';
import adminEncryptionRoutes from './routes/admin-encryption.routes';
import adminInsightsRoutes from './routes/admin-insights.routes';
import healthRoutes from './routes/health.routes';
import companySecretRoutes from './modules/company-secrets/company-secret.routes';
import notificationRoutes from './modules/notifications/notification.routes';
import privateVaultRoutes from './modules/private-vault/private-vault.routes';
import secretLogRoutes from './modules/logs/secret-log.routes';
import syncRoutes from './modules/sync/sync.routes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/admin', adminUserRoutes);
app.use('/admin', adminEncryptionRoutes);
app.use('/admin', adminInsightsRoutes);
app.use(companySecretRoutes);
app.use(notificationRoutes);
app.use(privateVaultRoutes);
app.use('/logs', secretLogRoutes);
app.use(syncRoutes);
app.use('/health', healthRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
