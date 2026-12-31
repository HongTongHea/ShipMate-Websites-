export const COOKIE_CONSENT_KEY = 'shipmate-cookie-consent';
export const COOKIE_CONSENT_COOKIE = 'shipmate_cookie_consent';
export const COOKIE_CONSENT_VERSION = 1;
export const COOKIE_OPEN_EVENT = 'shipmate:open-cookie-settings';
export const COOKIE_UPDATED_EVENT = 'shipmate:cookie-consent-updated';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function getCookieConsent() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.status || !parsed.preferences) {
      return null;
    }
    return {
      version: parsed.version || COOKIE_CONSENT_VERSION,
      status: parsed.status,
      preferences: {
        essential: true,
        functional: Boolean(parsed.preferences.functional),
        analytics: Boolean(parsed.preferences.analytics),
      },
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return null;
  }
}

export function saveCookieConsent({ status, preferences }) {
  const payload = {
    version: COOKIE_CONSENT_VERSION,
    status,
    preferences: {
      essential: true,
      functional: Boolean(preferences?.functional),
      analytics: Boolean(preferences?.analytics),
    },
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write failure in restricted contexts
    }

    try {
      const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${COOKIE_CONSENT_COOKIE}=${encodeURIComponent(
        status
      )}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax${secureFlag}`;
    } catch {
      // Ignore cookie write failure
    }

    window.dispatchEvent(new CustomEvent(COOKIE_UPDATED_EVENT, { detail: payload }));
  }

  return payload;
}

export function openCookieSettings() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(COOKIE_OPEN_EVENT));
  }
}
