import {
  clearStoredAuth,
  getStoredApiUrl,
  getStoredAuth,
  setStoredAuth
} from '../storage/extension-storage.js';

async function request(path, options = {}) {
  const apiUrl = await getStoredApiUrl();
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message = data?.error?.message || data?.message || 'Request failed.';
    const error = new Error(message);
    error.status = response.status;
    error.payload = data;
    throw error;
  }

  return data;
}

export async function login(email, password) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export async function refreshToken() {
  const auth = await getStoredAuth();
  if (!auth?.refreshToken) {
    throw new Error('Missing refresh token.');
  }

  const result = await request('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({
      refreshToken: auth.refreshToken
    })
  });

  await setStoredAuth({
    ...auth,
    accessToken: result.accessToken
  });

  return result.accessToken;
}

export async function authenticatedRequest(path, options = {}, retry = true) {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) {
    throw new Error('Not authenticated.');
  }

  try {
    return await request(path, {
      ...options,
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        ...(options.headers || {})
      }
    });
  } catch (error) {
    if (error.status === 401 && retry) {
      try {
        const accessToken = await refreshToken();
        return await request(path, {
          ...options,
          headers: {
            Authorization: `Bearer ${accessToken}`,
            ...(options.headers || {})
          }
        });
      } catch {
        await clearStoredAuth();
      }
    }
    throw error;
  }
}

export async function syncExtension() {
  return authenticatedRequest('/sync/extension');
}

export async function logout() {
  const auth = await getStoredAuth();
  if (!auth?.refreshToken) {
    return;
  }

  await authenticatedRequest('/auth/logout', {
    method: 'POST',
    body: JSON.stringify({
      refreshToken: auth.refreshToken
    })
  }).catch(() => undefined);
}

export async function logSecretAction(secretType, secretId, action) {
  return authenticatedRequest('/logs/secret-action', {
    method: 'POST',
    body: JSON.stringify({
      secretType,
      secretId,
      action,
      platform: 'EXTENSION'
    })
  });
}
