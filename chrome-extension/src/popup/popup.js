import { logSecretAction, login, logout, syncExtension } from '../api/client.js';
import { decryptPrivatePayload } from '../crypto/private-vault-crypto.js';
import { getDomainFamily, matchesDomainFamily } from '../domain/match.js';
import {
  clearAllExtensionData,
  getStoredApiUrl,
  getStoredAuth,
  getStoredLoginCredentials,
  getStoredMasterPassword,
  getStoredSync,
  setStoredApiUrl,
  setStoredAuth,
  setStoredLoginCredentials,
  setStoredMasterPassword,
  setStoredSync
} from '../storage/extension-storage.js';

const elements = {
  apiUrl: document.getElementById('api-url'),
  saveConfig: document.getElementById('save-config'),
  email: document.getElementById('email'),
  password: document.getElementById('password'),
  loginButton: document.getElementById('login-button'),
  logoutButton: document.getElementById('logout-button'),
  syncButton: document.getElementById('sync-button'),
  unlockButton: document.getElementById('unlock-button'),
  masterPassword: document.getElementById('master-password'),
  loginCard: document.getElementById('login-card'),
  sessionCard: document.getElementById('session-card'),
  vaultCard: document.getElementById('vault-card'),
  matchesCard: document.getElementById('matches-card'),
  matchesList: document.getElementById('matches-list'),
  matchDebug: document.getElementById('match-debug'),
  status: document.getElementById('status'),
  userSummary: document.getElementById('user-summary'),
  currentDomain: document.getElementById('current-domain')
};

let activeTab = null;
let unlockedPrivateSecrets = [];

function normalizeApiUrl(value) {
  return value.trim().replace(/\/+$/, '');
}

function getDisplayDomain(value) {
  if (!value) {
    return 'Aktif sekme bulunamadı.';
  }

  try {
    return new URL(value).hostname;
  } catch {
    return value;
  }
}

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.style.color = isError ? '#dc2626' : '#2563eb';
}

function toggleAuthenticatedUi(auth) {
  const isAuthenticated = Boolean(auth?.accessToken);
  elements.loginCard.classList.toggle('hidden', isAuthenticated);
  elements.sessionCard.classList.toggle('hidden', !isAuthenticated);
  elements.vaultCard.classList.toggle('hidden', !isAuthenticated);
  elements.matchesCard.classList.toggle('hidden', !isAuthenticated);

  if (auth?.user) {
    elements.userSummary.textContent = `${auth.user.fullName} • ${auth.user.role}`;
  } else {
    elements.userSummary.textContent = '-';
  }
}

async function getActiveTab() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'GET_ACTIVE_TAB' }, resolve);
  });
}

function getCurrentUrl() {
  return activeTab?.url || '';
}

function looksLikeVaultoraLoginPage() {
  const url = getCurrentUrl().toLowerCase();
  const title = (activeTab?.title || '').toLowerCase();
  return url.includes('/login') && title.includes('barpass');
}

function getMatchingCompanySecrets(syncData) {
  return (syncData?.companySecrets || []).filter(
    (secret) => secret.useInExtension && (secret.domain || secret.url) && matchesDomainFamily(getCurrentUrl(), secret)
  );
}

function getMatchingPrivateSecrets() {
  return unlockedPrivateSecrets.filter(
    (secret) => secret.useInExtension && (secret.domain || secret.url) && matchesDomainFamily(getCurrentUrl(), secret)
  );
}

function getMatchDebugLines(syncData) {
  const currentUrl = getCurrentUrl();
  const currentFamily = getDomainFamily(currentUrl);
  const companySecrets = syncData?.companySecrets || [];
  const privateSecrets = unlockedPrivateSecrets || [];
  const lines = [
    `Aktif URL: ${currentUrl || '-'}`,
    `Aktif domain ailesi: ${currentFamily || '-'}`,
    `Şirket şifresi sayısı: ${companySecrets.length}`,
    `Açılan özel kayıt sayısı: ${privateSecrets.length}`,
    `BarPass login sayfası: ${looksLikeVaultoraLoginPage() ? 'evet' : 'hayır'}`
  ];

  const companyReasons = companySecrets.map((secret) => {
    const secretSource = secret.domain || secret.url || '-';
    const secretFamily = getDomainFamily(secretSource);
    const isMatch = matchesDomainFamily(currentUrl, secret);
    return `- ${secret.title}: ${isMatch ? 'eşleşti' : 'eşleşmedi'} | kaynak=${secretSource} | aile=${secretFamily || '-'} | eklentideKullan=${secret.useInExtension}`;
  });

  const privateReasons = privateSecrets.map((secret) => {
    const secretSource = secret.domain || secret.url || '-';
    const secretFamily = getDomainFamily(secretSource);
    const isMatch = matchesDomainFamily(currentUrl, secret);
    return `- ${secret.title}: ${isMatch ? 'eşleşti' : 'eşleşmedi'} | kaynak=${secretSource} | aile=${secretFamily || '-'} | eklentideKullan=${secret.useInExtension}`;
  });

  if (companyReasons.length > 0) {
    lines.push('', 'Şirket Şifreleri:', ...companyReasons);
  }

  if (privateReasons.length > 0) {
    lines.push('', 'Özel Kasa:', ...privateReasons);
  }

  if (companyReasons.length === 0 && privateReasons.length === 0) {
    lines.push('', 'Henüz incelenecek kayıt yok.');
  }

  return lines.join('\n');
}

async function unlockPrivateSecrets() {
  const syncData = await getStoredSync();
  const masterPassword = elements.masterPassword.value;

  if (!syncData?.privateVault?.hasVault) {
    setStatus('Bu kullanıcı için özel kasa henüz oluşturulmamış.', true);
    return;
  }

  if (!masterPassword) {
    setStatus('Ana şifre gerekli.', true);
    return;
  }

  try {
    unlockedPrivateSecrets = await Promise.all(
      (syncData.privateSecrets || []).map(async (secret) => ({
        id: secret.id,
        title: secret.title,
        domain: secret.domain,
        url: secret.url,
        useInExtension: secret.useInExtension,
        version: secret.version,
        username: await decryptPrivatePayload(secret.encryptedUsername, masterPassword),
        password: await decryptPrivatePayload(secret.encryptedPassword, masterPassword),
        notes: secret.encryptedNotes ? await decryptPrivatePayload(secret.encryptedNotes, masterPassword) : ''
      }))
    );

    await setStoredMasterPassword(masterPassword);
    setStatus('Özel kasa açıldı.');
    await renderMatches();
  } catch (error) {
    unlockedPrivateSecrets = [];
    setStatus(error.message || 'Özel kasa açılamadı.', true);
    elements.matchDebug.textContent = getMatchDebugLines(syncData);
  }
}

async function fillSecret(secret) {
  const confirmed = confirm(`"${secret.title}" kaydını bu sayfaya doldurmak istiyor musun?`);
  if (!confirmed) {
    return;
  }

  const response = await new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        type: 'FILL_ACTIVE_TAB',
        payload: {
          username: secret.username,
          password: secret.password
        }
      },
      resolve
    );
  });

  if (!response?.success) {
    throw new Error(response?.message || 'Otomatik doldurma başarısız oldu.');
  }

  if (secret.secretType) {
    await logSecretAction(secret.secretType, secret.id, 'AUTOFILL');
  }
  setStatus('Alanlar dolduruldu.');
}

function renderSecretCard(secret) {
  const wrapper = document.createElement('div');
  wrapper.className = 'secret-card';

  const title = document.createElement('h3');
  title.textContent = secret.title;

  const meta = document.createElement('p');
  meta.className = 'secret-meta';
  meta.textContent = `${secret.sourceLabel} • ${secret.domain || secret.url || 'domain yok'}`;

  const username = document.createElement('p');
  username.className = 'secret-meta';
  username.textContent = `Kullanıcı: ${secret.username || '-'}`;

  const actions = document.createElement('div');
  actions.className = 'secret-actions';

  const fillButton = document.createElement('button');
  fillButton.textContent = 'Doldur';
  fillButton.addEventListener('click', async () => {
    try {
      await fillSecret(secret);
    } catch (error) {
      setStatus(error.message || 'Otomatik doldurma başarısız oldu.', true);
    }
  });

  actions.appendChild(fillButton);
  wrapper.append(title, meta, username, actions);
  return wrapper;
}

async function getPanelLoginMatch() {
  const credentials = await getStoredLoginCredentials();
  if (!credentials?.email || !credentials?.password || !looksLikeVaultoraLoginPage()) {
    return null;
  }

  return {
    id: 'BarPass-panel-login',
    title: 'BarPass Panel Girişi',
    domain: getDisplayDomain(getCurrentUrl()),
    url: getCurrentUrl(),
    username: credentials.email,
    password: credentials.password,
    sourceLabel: 'Kayıtlı Oturum Bilgisi',
    secretType: null
  };
}

async function renderMatches() {
  const syncData = await getStoredSync();
  const panelLoginMatch = await getPanelLoginMatch();

  if (!syncData && !panelLoginMatch) {
    elements.matchesList.innerHTML = '';
    elements.matchesList.textContent = 'Henüz eşitleme verisi yok.';
    elements.matchDebug.textContent = 'Eşitleme verisi bulunamadı.';
    return;
  }

  const companyMatches = (syncData ? getMatchingCompanySecrets(syncData) : []).map((secret) => ({
    ...secret,
    sourceLabel: 'Şirket Şifresi',
    secretType: 'COMPANY'
  }));

  const privateMatches = getMatchingPrivateSecrets().map((secret) => ({
    ...secret,
    sourceLabel: 'Özel Kasa',
    secretType: 'PRIVATE'
  }));

  const matches = [...(panelLoginMatch ? [panelLoginMatch] : []), ...companyMatches, ...privateMatches];
  elements.matchesList.innerHTML = '';
  elements.matchDebug.textContent = getMatchDebugLines(syncData);

  if (matches.length === 0) {
    elements.matchesList.textContent = 'Bu sayfa için doldurulabilecek kayıt bulunamadı.';
    return;
  }

  matches.forEach((secret) => {
    elements.matchesList.appendChild(renderSecretCard(secret));
  });
}

async function performSync() {
  const result = await syncExtension();
  await setStoredSync(result);
  setStatus('Eşitleme tamamlandı.');
  await renderMatches();
}

async function bootstrap() {
  activeTab = await getActiveTab();
  elements.currentDomain.textContent = getDisplayDomain(activeTab?.url || '');
  elements.apiUrl.value = await getStoredApiUrl();
  elements.masterPassword.value = await getStoredMasterPassword();

  const auth = await getStoredAuth();
  const credentials = await getStoredLoginCredentials();
  if (credentials?.email) {
    elements.email.value = credentials.email;
  }
  if (credentials?.password) {
    elements.password.value = credentials.password;
  }

  toggleAuthenticatedUi(auth);

  if (auth?.accessToken) {
    try {
      const syncData = await getStoredSync();
      if (!syncData) {
        await performSync();
      } else {
        await renderMatches();
      }

      if (elements.masterPassword.value) {
        await unlockPrivateSecrets();
      }
    } catch (error) {
      setStatus(error.message || 'Başlangıç eşitlemesi başarısız oldu.', true);
    }
    return;
  }

  await renderMatches();
}

elements.saveConfig.addEventListener('click', async () => {
  await setStoredApiUrl(normalizeApiUrl(elements.apiUrl.value));
  setStatus('API URL kaydedildi.');
});

elements.loginButton.addEventListener('click', async () => {
  try {
    const email = elements.email.value.trim();
    const password = elements.password.value;
    const result = await login(email, password);
    await setStoredAuth({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user: result.user
    });
    await setStoredLoginCredentials({ email, password });
    toggleAuthenticatedUi(await getStoredAuth());
    setStatus(result.user.mustChangePassword ? 'Giriş başarılı. İlk şifre değişikliği gerekiyor.' : 'Giriş başarılı.');
    await performSync();
    if (elements.masterPassword.value) {
      await unlockPrivateSecrets();
    }
  } catch (error) {
    setStatus(error.message || 'Giriş başarısız oldu.', true);
  }
});

elements.syncButton.addEventListener('click', async () => {
  try {
    await performSync();
    if (elements.masterPassword.value) {
      await unlockPrivateSecrets();
    }
  } catch (error) {
    setStatus(error.message || 'Eşitleme başarısız oldu.', true);
  }
});

elements.unlockButton.addEventListener('click', unlockPrivateSecrets);

elements.logoutButton.addEventListener('click', async () => {
  await logout();
  await clearAllExtensionData();
  unlockedPrivateSecrets = [];
  toggleAuthenticatedUi(null);
  elements.matchesList.innerHTML = '';
  elements.matchDebug.textContent = '';
  elements.masterPassword.value = '';
  setStatus('Çıkış yapıldı.');
  await renderMatches();
});

bootstrap();

