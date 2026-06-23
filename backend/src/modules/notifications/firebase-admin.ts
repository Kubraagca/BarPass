import { readFileSync } from 'node:fs';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';

let initialized = false;

function resolveServiceAccount() {
  if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const rawValue = env.FIREBASE_SERVICE_ACCOUNT_JSON.trim();
    const jsonContent = rawValue.startsWith('{') ? rawValue : readFileSync(rawValue, 'utf8');

    return JSON.parse(jsonContent) as {
      project_id: string;
      client_email: string;
      private_key: string;
    };
  }

  if (env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    return {
      project_id: env.FIREBASE_PROJECT_ID,
      client_email: env.FIREBASE_CLIENT_EMAIL,
      private_key: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    };
  }

  throw new ApiError(
    500,
    'Firebase credentials are missing. Configure FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY.',
    'FIREBASE_NOT_CONFIGURED'
  );
}

export function getFirebaseMessaging() {
  if (!initialized) {
    if (getApps().length === 0) {
      const serviceAccount = resolveServiceAccount();
      initializeApp({
        credential: cert({
          projectId: serviceAccount.project_id,
          clientEmail: serviceAccount.client_email,
          privateKey: serviceAccount.private_key
        })
      });
    }
    initialized = true;
  }

  return getMessaging();
}
