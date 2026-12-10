import { useEffect, useRef, useState } from 'react';

export const LANGUAGES = [
  {
    code: 'en',
    short: 'En',
    badge: 'EN',
    name: 'English',
    native: 'English',
    country: 'United States',
    flagUrl: 'https://flagcdn.com/w40/us.png',
    flagUrl2x: 'https://flagcdn.com/w80/us.png',
  },
  {
    code: 'km',
    short: 'Kh',
    badge: 'KH',
    name: 'Khmer',
    native: 'ខ្មែរ',
    country: 'Cambodia',
    flagUrl: 'https://flagcdn.com/w40/kh.png',
    flagUrl2x: 'https://flagcdn.com/w80/kh.png',
  },
  {
    code: 'es',
    short: 'Sp',
    badge: 'SP',
    name: 'Spanish',
    native: 'Español',
    country: 'Spain',
    flagUrl: 'https://flagcdn.com/w40/es.png',
    flagUrl2x: 'https://flagcdn.com/w80/es.png',
  },
  {
    code: 'fr',
    short: 'Fr',
    badge: 'FR',
    name: 'French',
    native: 'Français',
    country: 'France',
    flagUrl: 'https://flagcdn.com/w40/fr.png',
    flagUrl2x: 'https://flagcdn.com/w80/fr.png',
  },
];

const VALID_CODES = new Set(LANGUAGES.map((l) => l.code));

export function LangFlag({ code, size = 20 }) {
  const height = Math.round((size * 14) / 20);
  const item = LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
  return (
    <img
      src={item.flagUrl}
      srcSet={`${item.flagUrl2x} 2x`}
      alt={item.country}
      className="lang-flag"
      width={size}
      height={height}
      loading="eager"
      decoding="async"
    />
  );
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
