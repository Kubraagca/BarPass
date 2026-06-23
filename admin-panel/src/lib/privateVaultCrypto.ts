function decodeBase64(value: string) {
  const binary = window.atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encodeBase64(bytes: Uint8Array) {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return window.btoa(binary);
}

function concatBytes(left: Uint8Array, right: Uint8Array) {
  const merged = new Uint8Array(left.length + right.length);
  merged.set(left, 0);
  merged.set(right, left.length);
  return merged;
}

export async function decryptPrivateVaultPayload(payload: string, password: string) {
  const parsed = JSON.parse(payload) as {
    iv: string;
    salt: string;
    cipherText: string;
    mac: string;
  };

  const encoder = new TextEncoder();
  const passwordKey = await window.crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: decodeBase64(parsed.salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    passwordKey,
    {
      name: 'AES-GCM',
      length: 256
    },
    false,
    ['decrypt']
  );

  const decrypted = await window.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: decodeBase64(parsed.iv)
    },
    key,
    concatBytes(decodeBase64(parsed.cipherText), decodeBase64(parsed.mac))
  );

  return new TextDecoder().decode(decrypted);
}

export function generatePrivateVaultSalt() {
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  return encodeBase64(bytes);
}

export async function encryptPrivateVaultPayload(plainText: string, password: string) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const passwordKey = await window.crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    passwordKey,
    {
      name: 'AES-GCM',
      length: 256
    },
    false,
    ['encrypt']
  );

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv
    },
    key,
    encoder.encode(plainText)
  );

  const encryptedBytes = new Uint8Array(encryptedBuffer);
  const cipherText = encryptedBytes.slice(0, encryptedBytes.length - 16);
  const mac = encryptedBytes.slice(encryptedBytes.length - 16);

  return {
    iv: encodeBase64(iv),
    salt: encodeBase64(salt),
    cipherText: encodeBase64(cipherText),
    mac: encodeBase64(mac)
  };
}
