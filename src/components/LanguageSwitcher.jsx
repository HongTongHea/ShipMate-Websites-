import { useEffect, useRef, useState } from 'react';

export const LANGUAGES = [
  { code: 'en', short: 'En', badge: 'EN', name: 'English', native: 'English' },
  { code: 'km', short: 'Kh', badge: 'KH', name: 'Khmer', native: 'ខ្មែរ' },
  { code: 'es', short: 'Sp', badge: 'SP', name: 'Spanish', native: 'Español' },
  { code: 'fr', short: 'Fr', badge: 'FR', name: 'French', native: 'Français' },
];

const VALID_CODES = new Set(LANGUAGES.map((l) => l.code));

export function LangFlag({ code, size = 20 }) {
  const height = Math.round((size * 14) / 20);
  switch (code) {
    case 'km':
      // Cambodia Flag (Blue / Red / Blue with Angkor Wat silhouette)
      return (
        <svg className="lang-flag-svg" width={size} height={height} viewBox="0 0 28 20" aria-hidden="true">
          <rect width="28" height="20" fill="#032EA1" />
          <rect y="5" width="28" height="10" fill="#E00025" />
          {/* Angkor Wat white temple silhouette */}
          <path
            d="M8.5 13.8h11v-1h-.8v-1.6h-.7v-1.4l-.8-1-.8 1v1.4h-.8V8.5l-.8-1.4-.8-1.3-.8 1.3-.8 1.4v1.7h-.8V9.8l-.8-1-.8 1v1.4h-.7v1.6h-.8v1z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'es':
      // Spain Flag (Red / Yellow / Red with coat-of-arms mark)
      return (
        <svg className="lang-flag-svg" width={size} height={height} viewBox="0 0 28 20" aria-hidden="true">
          <rect width="28" height="20" fill="#AA151B" />
          <rect y="5" width="28" height="10" fill="#F1BF00" />
          <rect x="6.5" y="7.4" width="3.8" height="4.8" rx="0.8" fill="#AA151B" />
          <rect x="7.3" y="8.2" width="2.2" height="3.2" rx="0.3" fill="#F1BF00" />
          <circle cx="8.4" cy="6.8" r="0.9" fill="#AA151B" />
        </svg>
      );
    case 'fr':
      // France Flag (Blue / White / Red vertical tricolor)
      return (
        <svg className="lang-flag-svg" width={size} height={height} viewBox="0 0 28 20" aria-hidden="true">
          <rect width="9.4" height="20" fill="#002395" />
          <rect x="9.3" width="9.4" height="20" fill="#FFFFFF" />
          <rect x="18.6" width="9.4" height="20" fill="#ED2939" />
        </svg>
      );
    case 'en':
    default:
      // United States Flag (Red & White stripes + Navy Canton with stars)
      return (
        <svg className="lang-flag-svg" width={size} height={height} viewBox="0 0 28 20" aria-hidden="true">
          <rect width="28" height="20" fill="#FFFFFF" />
          <rect y="0" width="28" height="1.6" fill="#B22234" />
          <rect y="3.1" width="28" height="1.6" fill="#B22234" />
          <rect y="6.2" width="28" height="1.6" fill="#B22234" />
          <rect y="9.3" width="28" height="1.6" fill="#B22234" />
          <rect y="12.4" width="28" height="1.6" fill="#B22234" />
          <rect y="15.5" width="28" height="1.6" fill="#B22234" />
          <rect y="18.4" width="28" height="1.6" fill="#B22234" />
          <rect width="12.5" height="10.9" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="2.3" cy="2.1" r="0.65" />
            <circle cx="5.1" cy="2.1" r="0.65" />
            <circle cx="7.9" cy="2.1" r="0.65" />
            <circle cx="10.5" cy="2.1" r="0.65" />
            <circle cx="3.7" cy="4.2" r="0.65" />
            <circle cx="6.5" cy="4.2" r="0.65" />
            <circle cx="9.2" cy="4.2" r="0.65" />
            <circle cx="2.3" cy="6.3" r="0.65" />
            <circle cx="5.1" cy="6.3" r="0.65" />
            <circle cx="7.9" cy="6.3" r="0.65" />
            <circle cx="10.5" cy="6.3" r="0.65" />
            <circle cx="3.7" cy="8.5" r="0.65" />
            <circle cx="6.5" cy="8.5" r="0.65" />
            <circle cx="9.2" cy="8.5" r="0.65" />
          </g>
        </svg>
      );
  }
}

function readCookieLang() {
  try {
    const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
    if (match) {
      const val = decodeURIComponent(match[1]);
      const parts = val.split('/').filter(Boolean);
      const target = parts[parts.length - 1];
      if (target && VALID_CODES.has(target)) return target;
    }
  } catch {
    // Ignore cookie read error
  }
  return null;
}

function setGoogTransCookie(code) {
  const host = window.location.hostname;
  const isLocal = host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host);
  if (code === 'en') {
    document.cookie = 'googtrans=/en/en; path=/';
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    if (!isLocal) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.${host}`;
    }
  } else {
    document.cookie = `googtrans=/en/${code}; path=/`;
    if (!isLocal) {
      document.cookie = `googtrans=/en/${code}; path=/; domain=.${host}`;
    }
  }
}

function triggerGoogleTranslateCombo(code) {
  const combo = document.querySelector('.goog-te-combo');
  if (!combo) return false;
  combo.value = code;
  combo.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function applyDocumentLanguageClass(code) {
  const normalized = VALID_CODES.has(code) ? code : 'en';
  document.documentElement.setAttribute('data-lang', normalized);
  if (normalized === 'km') {
    document.documentElement.classList.add('kantumruy-pro');
  } else {
    document.documentElement.classList.remove('kantumruy-pro');
  }
}

export default function LanguageSwitcher({ variant = 'dropdown' }) {
  const [lang, setLang] = useState(() => {
    const cookieLang = readCookieLang();
    if (cookieLang) return cookieLang;
    const saved = localStorage.getItem('shipmate-lang');
    return saved && VALID_CODES.has(saved) ? saved : 'en';
  });
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const retryRef = useRef(null);

  const currentLang = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    applyDocumentLanguageClass(lang);
  }, [lang]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const onLangEvent = (e) => {
      if (e.detail && VALID_CODES.has(e.detail)) {
        setLang(e.detail);
      }
    };
    window.addEventListener('shipmate-lang-change', onLangEvent);
    return () => {
      window.removeEventListener('shipmate-lang-change', onLangEvent);
      if (retryRef.current) clearInterval(retryRef.current);
    };
  }, []);

  const selectLanguage = (code) => {
    if (!VALID_CODES.has(code)) return;
    setLang(code);
    setOpen(false);
    localStorage.setItem('shipmate-lang', code);
    applyDocumentLanguageClass(code);
    setGoogTransCookie(code);
    window.dispatchEvent(new CustomEvent('shipmate-lang-change', { detail: code }));

    if (retryRef.current) {
      clearInterval(retryRef.current);
      retryRef.current = null;
    }

    if (code === 'en') {
      const triggered = triggerGoogleTranslateCombo('en');
      const isTranslated =
        document.documentElement.classList.contains('translated-ltr') ||
        document.documentElement.classList.contains('translated-rtl');
      if (isTranslated) {
        try {
          const bannerFrame = document.querySelector('iframe.goog-te-banner-frame, iframe.VIpgJd-ZVi9od-ORHb-OEVmcd');
          const restoreBtn = bannerFrame?.contentDocument?.querySelector('[id=":1.restore"], button[id*="restore"]');
          if (restoreBtn) {
            restoreBtn.click();
            return;
          }
        } catch {
          // Cross-origin frame access ignored
        }
        if (!triggered) {
          window.location.reload();
        } else {
          setTimeout(() => {
            if (
              document.documentElement.classList.contains('translated-ltr') ||
              document.documentElement.classList.contains('translated-rtl')
            ) {
              window.location.reload();
            }
          }, 250);
        }
      }
      return;
    }

    if (!triggerGoogleTranslateCombo(code)) {
      let attempts = 0;
      retryRef.current = setInterval(() => {
        attempts += 1;
        if (triggerGoogleTranslateCombo(code) || attempts >= 16) {
          clearInterval(retryRef.current);
          retryRef.current = null;
        }
      }, 250);
    }
  };

  // Compact horizontal pill group with Flags for Mobile Navigation Drawer
  if (variant === 'pills') {
    return (
      <div className="lang-pills notranslate" translate="no" role="group" aria-label="Switch language">
        {LANGUAGES.map((item) => (
          <button
            key={item.code}
            type="button"
            className={`lang-pill-btn${lang === item.code ? ' active' : ''}`}
            onClick={() => selectLanguage(item.code)}
            aria-pressed={lang === item.code}
            title={`Translate to ${item.name}`}
          >
            <LangFlag code={item.code} size={18} />
            <span>{item.short}</span>
          </button>
        ))}
      </div>
    );
  }

  // Sleek 40px Header Dropdown Switcher with Country Flag (En / Kh / Sp / Fr)
  return (
    <div className="lang-switcher notranslate" translate="no" ref={wrapRef}>
      <button
        type="button"
        className={`lang-trigger${open ? ' open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Language: ${currentLang.name}. Switch language`}
        title="Translate website (Google Translate)"
      >
        <LangFlag code={currentLang.code} size={20} />
        <span className="lang-trigger-code">{currentLang.short}</span>
        <svg
          className="lang-caret-icon"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="lang-menu" role="menu" aria-label="Select website language">
          <div className="lang-menu-head">Google Translate</div>
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              role="menuitemradio"
              aria-checked={lang === item.code}
              className={`lang-menu-item${lang === item.code ? ' active' : ''}`}
              onClick={() => selectLanguage(item.code)}
            >
              <LangFlag code={item.code} size={24} />
              <span className="lang-label-col">
                <strong className={item.code === 'km' ? 'kantumruy-pro' : undefined}>{item.native}</strong>
                <small>{item.name} &bull; {item.short}</small>
              </span>
              {lang === item.code && (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
