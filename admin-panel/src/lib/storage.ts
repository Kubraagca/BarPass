const TOKEN_KEY = 'Vaultora_admin_access_token';
const REFRESH_TOKEN_KEY = 'Vaultora_admin_refresh_token';
const USER_KEY = 'Vaultora_admin_user';
const LAST_EMAIL_KEY = 'Vaultora_admin_last_email';
const REMEMBER_PASSWORD_KEY = 'Vaultora_admin_remember_password';
const LAST_PASSWORD_KEY = 'Vaultora_admin_last_password';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getStoredRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setStoredRefreshToken(token: string) {
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

export function clearStoredRefreshToken() {
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setStoredUser(user: unknown) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredUser() {
  localStorage.removeItem(USER_KEY);
}

export function getStoredLastEmail() {
  return localStorage.getItem(LAST_EMAIL_KEY);
}

export function setStoredLastEmail(email: string) {
  localStorage.setItem(LAST_EMAIL_KEY, email);
}

export function getStoredRememberPassword() {
  return localStorage.getItem(REMEMBER_PASSWORD_KEY) === 'true';
}

export function setStoredRememberPassword(value: boolean) {
  localStorage.setItem(REMEMBER_PASSWORD_KEY, String(value));
}

export function getStoredLastPassword() {
  return localStorage.getItem(LAST_PASSWORD_KEY) ?? '';
}

export function setStoredLastPassword(password: string) {
  localStorage.setItem(LAST_PASSWORD_KEY, password);
}

export function clearStoredLastPassword() {
  localStorage.removeItem(LAST_PASSWORD_KEY);
}
