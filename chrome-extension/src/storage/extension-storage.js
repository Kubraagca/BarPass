export const STORAGE_KEYS = {
  apiUrl: 'Vaultora.apiUrl',
  auth: 'Vaultora.auth',
  sync: 'Vaultora.sync',
  masterPassword: 'Vaultora.masterPassword',
  loginCredentials: 'Vaultora.loginCredentials'
};

export async function getStoredApiUrl() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.apiUrl);
  return result[STORAGE_KEYS.apiUrl] || 'http://localhost:3001';
}

export async function setStoredApiUrl(apiUrl) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.apiUrl]: apiUrl
  });
}

export async function getStoredAuth() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.auth);
  return result[STORAGE_KEYS.auth] || null;
}

export async function setStoredAuth(auth) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.auth]: auth
  });
}

export async function clearStoredAuth() {
  await chrome.storage.local.remove(STORAGE_KEYS.auth);
}

export async function getStoredSync() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.sync);
  return result[STORAGE_KEYS.sync] || null;
}

export async function setStoredSync(sync) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.sync]: sync
  });
}

export async function clearStoredSync() {
  await chrome.storage.local.remove(STORAGE_KEYS.sync);
}

export async function getStoredMasterPassword() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.masterPassword);
  return result[STORAGE_KEYS.masterPassword] || '';
}

export async function setStoredMasterPassword(masterPassword) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.masterPassword]: masterPassword
  });
}

export async function clearStoredMasterPassword() {
  await chrome.storage.local.remove(STORAGE_KEYS.masterPassword);
}

export async function getStoredLoginCredentials() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.loginCredentials);
  return result[STORAGE_KEYS.loginCredentials] || null;
}

export async function setStoredLoginCredentials(credentials) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.loginCredentials]: credentials
  });
}

export async function clearStoredLoginCredentials() {
  await chrome.storage.local.remove(STORAGE_KEYS.loginCredentials);
}

export async function clearAllExtensionData() {
  await Promise.all([
    clearStoredAuth(),
    clearStoredSync(),
    clearStoredMasterPassword(),
    clearStoredLoginCredentials()
  ]);
}
