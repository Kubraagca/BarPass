const PANEL_STORAGE_KEYS = {
  accessToken: 'Vaultora_admin_access_token',
  refreshToken: 'Vaultora_admin_refresh_token',
  user: 'Vaultora_admin_user'
};

function findUsernameInput() {
  return (
    document.querySelector('input[type="email"]') ||
    document.querySelector('input[name*="email" i]') ||
    document.querySelector('input[name*="user" i]') ||
    document.querySelector('input[autocomplete="username"]') ||
    document.querySelector('input[type="text"]')
  );
}

function findPasswordInput() {
  return document.querySelector('input[type="password"]') || document.querySelector('input[name*="password" i]');
}

function setInputValue(element, value) {
  if (!element) {
    return;
  }

  const prototype = Object.getPrototypeOf(element);
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');

  if (descriptor?.set) {
    descriptor.set.call(element, value);
  } else {
    element.value = value;
  }

  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function isVaultoraPage() {
  return document.title.toLowerCase().includes('barpass');
}

function isVaultoraLoginPage() {
  return window.location.pathname.toLowerCase().includes('/login') && isVaultoraPage();
}

function fillCredentials(username, password, preserveExisting = false) {
  const usernameInput = findUsernameInput();
  const passwordInput = findPasswordInput();

  if (!passwordInput) {
    return {
      success: false,
      message: 'Password input not found on this page.'
    };
  }

  if (preserveExisting && (usernameInput?.value || passwordInput.value)) {
    return {
      success: true,
      message: 'Existing values preserved.'
    };
  }

  setInputValue(usernameInput, username || '');
  setInputValue(passwordInput, password || '');

  return {
    success: true,
    message: 'Credentials filled successfully.'
  };
}

function getPanelSession() {
  const accessToken = window.localStorage.getItem(PANEL_STORAGE_KEYS.accessToken);
  const refreshToken = window.localStorage.getItem(PANEL_STORAGE_KEYS.refreshToken);
  const rawUser = window.localStorage.getItem(PANEL_STORAGE_KEYS.user);

  if (!accessToken || !refreshToken || !rawUser) {
    return null;
  }

  try {
    return {
      accessToken,
      refreshToken,
      user: JSON.parse(rawUser)
    };
  } catch {
    return null;
  }
}

async function syncPanelSessionToExtension() {
  if (!isVaultoraPage()) {
    return;
  }

  const session = getPanelSession();
  if (!session) {
    return;
  }

  await chrome.runtime.sendMessage({
    type: 'STORE_PANEL_SESSION',
    payload: session
  });
}

async function syncTypedCredentialsToExtension() {
  if (!isVaultoraLoginPage()) {
    return;
  }

  const usernameInput = findUsernameInput();
  const passwordInput = findPasswordInput();
  if (!usernameInput || !passwordInput) {
    return;
  }

  const email = usernameInput.value.trim();
  const password = passwordInput.value;
  if (!email || !password) {
    return;
  }

  await chrome.runtime.sendMessage({
    type: 'STORE_LOGIN_CREDENTIALS',
    payload: { email, password }
  });
}

async function tryAutofillVaultoraLogin() {
  if (!isVaultoraLoginPage()) {
    return;
  }

  const usernameInput = findUsernameInput();
  const passwordInput = findPasswordInput();
  if (!usernameInput || !passwordInput) {
    return;
  }

  const response = await chrome.runtime.sendMessage({ type: 'GET_STORED_LOGIN_CREDENTIALS' });
  const credentials = response?.credentials;
  if (!credentials?.email || !credentials?.password) {
    return;
  }

  fillCredentials(credentials.email, credentials.password, true);
}

function bindLoginCapture() {
  if (!isVaultoraLoginPage()) {
    return false;
  }

  const form = findPasswordInput()?.closest('form');
  if (!form || form.dataset.VaultoraBound === 'true') {
    return false;
  }

  form.dataset.VaultoraBound = 'true';
  form.addEventListener('submit', () => {
    void syncTypedCredentialsToExtension();
  });
  return true;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'FILL_CREDENTIALS') {
    return false;
  }

  const result = fillCredentials(message.payload.username || '', message.payload.password || '');
  sendResponse(result);
  return true;
});

async function bootstrap() {
  bindLoginCapture();
  await tryAutofillVaultoraLogin();
  await syncPanelSessionToExtension();
}

function startVaultoraWatchers() {
  if (!isVaultoraPage()) {
    return;
  }

  let attempts = 0;
  const maxAttempts = 30;
  const intervalId = window.setInterval(async () => {
    attempts += 1;
    bindLoginCapture();
    await tryAutofillVaultoraLogin();
    await syncPanelSessionToExtension();

    if (attempts >= maxAttempts) {
      window.clearInterval(intervalId);
    }
  }, 1000);

  const observer = new MutationObserver(() => {
    void bindLoginCapture();
    void tryAutofillVaultoraLogin();
    void syncPanelSessionToExtension();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  window.addEventListener('beforeunload', () => {
    window.clearInterval(intervalId);
    observer.disconnect();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void bootstrap();
    startVaultoraWatchers();
  });
} else {
  void bootstrap();
  startVaultoraWatchers();
}

