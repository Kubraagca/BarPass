function decodeBase64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function deriveKey(password, saltBase64) {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: decodeBase64(saltBase64),
      iterations: 100000
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256
    },
    false,
    ['decrypt']
  );
}

export async function decryptPrivatePayload(payload, password) {
  const json = JSON.parse(payload);
  const iv = decodeBase64(json.iv);
  const cipherBytes = decodeBase64(json.cipherText);
  const macBytes = decodeBase64(json.mac);
  const encrypted = new Uint8Array(cipherBytes.length + macBytes.length);
  encrypted.set(cipherBytes, 0);
  encrypted.set(macBytes, cipherBytes.length);

  const key = await deriveKey(password, json.salt);
  const plainBuffer = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv,
      tagLength: 128
    },
    key,
    encrypted
  );

  return new TextDecoder().decode(plainBuffer);
}
