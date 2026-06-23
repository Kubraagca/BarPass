import {
  getStoredApiUrl,
  getStoredLoginCredentials,
  setStoredApiUrl,
  setStoredAuth,
  setStoredLoginCredentials
} from '../storage/extension-storage.js';

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await getStoredApiUrl();
  if (!existing) {
    await setStoredApiUrl('http://localhost:3001');
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'GET_ACTIVE_TAB') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      sendResponse({
        id: tab?.id ?? null,
        url: tab?.url ?? null,
        title: tab?.title ?? null
      });
    });
    return true;
  }

  if (message?.type === 'GET_STORED_LOGIN_CREDENTIALS') {
    getStoredLoginCredentials()
      .then((credentials) => sendResponse({ credentials }))
      .catch(() => sendResponse({ credentials: null }));
    return true;
  }

  if (message?.type === 'STORE_PANEL_SESSION') {
    setStoredAuth(message.payload)
      .then(() => sendResponse({ success: true }))
      .catch(() => sendResponse({ success: false }));
    return true;
  }

  if (message?.type === 'STORE_LOGIN_CREDENTIALS') {
    setStoredLoginCredentials(message.payload)
      .then(() => sendResponse({ success: true }))
      .catch(() => sendResponse({ success: false }));
    return true;
  }

  if (message?.type === 'FILL_ACTIVE_TAB') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) {
        sendResponse({
          success: false,
          message: 'Active tab not found.'
        });
        return;
      }

      chrome.tabs.sendMessage(
        tab.id,
        {
          type: 'FILL_CREDENTIALS',
          payload: message.payload
        },
        (response) => {
          if (chrome.runtime.lastError) {
            sendResponse({
              success: false,
              message: chrome.runtime.lastError.message
            });
            return;
          }

          sendResponse(response || { success: false, message: 'No response from page.' });
        }
      );
    });
    return true;
  }

  return false;
});
