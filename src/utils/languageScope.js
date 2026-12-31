export const SITE_LANG_KEY = 'shipmate-site-lang';
export const ADMIN_LANG_KEY = 'shipmate-admin-lang';
const LEGACY_LANG_KEY = 'shipmate-lang';

export const VALID_LANG_CODES = new Set(['en', 'km', 'es', 'fr']);

export function getScopeFromPathname(pathname) {
  const path = String(pathname || (typeof window !== 'undefined' ? window.location.pathname : '/'));
  return path.startsWith('/admin') ? 'admin' : 'site';
}

export function getStorageKeyForScope(scope) {
  return scope === 'admin' ? ADMIN_LANG_KEY : SITE_LANG_KEY;
}

export function getSavedScopeLang(scope) {
  try {
    const key = getStorageKeyForScope(scope);
    const saved = window.localStorage.getItem(key);
    if (saved && VALID_LANG_CODES.has(saved)) return saved;
    if (scope === 'site') {
      const legacy = window.localStorage.getItem(LEGACY_LANG_KEY);
      if (legacy && VALID_LANG_CODES.has(legacy)) {
        window.localStorage.setItem(SITE_LANG_KEY, legacy);
        return legacy;
      }
    }
  } catch {
    // Ignore storage read error
  }
  return 'en';
}

export function saveScopeLang(scope, code) {
  if (!VALID_LANG_CODES.has(code)) return;
  try {
    window.localStorage.setItem(getStorageKeyForScope(scope), code);
  } catch {
    // Ignore storage write error
  }
}

export function applyDocumentLanguageClass(code) {
  const normalized = VALID_LANG_CODES.has(code) ? code : 'en';
  document.documentElement.setAttribute('data-lang', normalized);
  if (normalized === 'km') {
    document.documentElement.classList.add('kantumruy-pro');
  } else {
    document.documentElement.classList.remove('kantumruy-pro');
  }
}

export function writeGoogTransCookie(code, cookiePath = '/') {
  const host = window.location.hostname;
  const isLocal = host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host);
  if (code === 'en') {
    document.cookie = `googtrans=/en/en; path=${cookiePath}`;
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${cookiePath}`;
    if (!isLocal) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${cookiePath}; domain=.${host}`;
    }
  } else {
    document.cookie = `googtrans=/en/${code}; path=${cookiePath}`;
    if (!isLocal) {
      document.cookie = `googtrans=/en/${code}; path=${cookiePath}; domain=.${host}`;
    }
  }
}

export function restoreSiteGoogTransCookie() {
  const siteLang = getSavedScopeLang('site');
  writeGoogTransCookie(siteLang, '/');
}

export function triggerGoogleTranslateCombo(code) {
  const combo = document.querySelector('.goog-te-combo');
  if (!combo) return false;
  combo.value = code;
  combo.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

export function ensureGoogleTranslateReady(targetCode) {
  if (typeof window.__shipmateInitGoogleTranslate === 'function') {
    window.__shipmateInitGoogleTranslate(targetCode);
  }
}
