function safeHostname(value) {
  if (!value) {
    return null;
  }

  try {
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return new URL(value).hostname.toLowerCase();
    }

    return value.toLowerCase().replace(/^www\./, '');
  } catch {
    return value.toLowerCase().replace(/^www\./, '');
  }
}

function getBaseDomain(hostname) {
  if (!hostname) {
    return null;
  }

  const parts = hostname.replace(/^www\./, '').split('.').filter(Boolean);
  if (parts.length < 2) {
    return hostname;
  }

  return parts.slice(-2).join('.');
}

export function getDomainFamily(value) {
  const hostname = safeHostname(value);
  return getBaseDomain(hostname);
}

export function matchesDomainFamily(currentUrl, secret) {
  const currentHost = safeHostname(currentUrl);
  if (!currentHost) {
    return false;
  }

  const currentFamily = getBaseDomain(currentHost);
  const secretSource = secret.domain || secret.url;
  const secretHost = safeHostname(secretSource);

  if (!secretHost) {
    return false;
  }

  const secretFamily = getBaseDomain(secretHost);
  return currentFamily === secretFamily;
}
