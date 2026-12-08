const TOKEN_KEY = 'shipmate_admin_token';
const USER_KEY = 'shipmate_admin_user';
const REMEMBER_PREF_KEY = 'shipmate_admin_remember';
const REMEMBER_USER_KEY = 'shipmate_admin_remember_user';
const NAV_LOCK_KEY = 'shipmate_admin_nav_lock';

export function getAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function getStoredAdminUser() {
  try {
    const localToken = localStorage.getItem(TOKEN_KEY);
    if (localToken) {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    }
    const sessionToken = sessionStorage.getItem(TOKEN_KEY);
    if (sessionToken) {
      const raw = sessionStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function isRememberedSession() {
  try {
    return Boolean(localStorage.getItem(TOKEN_KEY));
  } catch {
    return false;
  }
}

export function getRememberedPreference() {
  try {
    return {
      remember: localStorage.getItem(REMEMBER_PREF_KEY) === 'true',
      username: localStorage.getItem(REMEMBER_USER_KEY) || '',
    };
  } catch {
    return { remember: false, username: '' };
  }
}

export function saveAdminSession({ token, user, remember }) {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);

    const target = remember ? localStorage : sessionStorage;
    target.setItem(TOKEN_KEY, token);
    target.setItem(USER_KEY, JSON.stringify(user));

    if (remember) {
      localStorage.setItem(REMEMBER_PREF_KEY, 'true');
      if (user?.username) {
        localStorage.setItem(REMEMBER_USER_KEY, user.username);
      }
    } else {
      localStorage.removeItem(REMEMBER_PREF_KEY);
      localStorage.removeItem(REMEMBER_USER_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function updateStoredAdminUser(user) {
  try {
    if (localStorage.getItem(TOKEN_KEY)) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else if (sessionStorage.getItem(TOKEN_KEY)) {
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearAdminSession(options = {}) {
  memoryNavLocked = false;
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(NAV_LOCK_KEY);
    if (typeof document !== 'undefined') delete document.documentElement.dataset.adminLocked;
    if (options.clearRemember) {
      localStorage.removeItem(REMEMBER_PREF_KEY);
      localStorage.removeItem(REMEMBER_USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getAdminAuthHeaders(extraHeaders = {}) {
  const token = getAdminToken();
  return token ? { ...extraHeaders, Authorization: `Bearer ${token}` } : { ...extraHeaders };
}

let memoryNavLocked = false;

export function setAdminNavLocked(locked) {
  memoryNavLocked = Boolean(locked);
  try {
    if (locked) {
      sessionStorage.setItem(NAV_LOCK_KEY, '1');
      if (typeof document !== 'undefined') document.documentElement.dataset.adminLocked = '1';
    } else {
      sessionStorage.removeItem(NAV_LOCK_KEY);
      if (typeof document !== 'undefined') delete document.documentElement.dataset.adminLocked;
    }
  } catch {
    // Ignore storage errors
  }
}

export function isAdminNavLocked() {
  try {
    return Boolean(getAdminToken()) && (memoryNavLocked || sessionStorage.getItem(NAV_LOCK_KEY) === '1');
  } catch {
    return memoryNavLocked && Boolean(getAdminToken());
  }
}
