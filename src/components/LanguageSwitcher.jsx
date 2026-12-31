import { useEffect, useRef, useState } from 'react';
import {
  VALID_LANG_CODES,
  applyDocumentLanguageClass,
  ensureGoogleTranslateReady,
  getSavedScopeLang,
  getScopeFromPathname,
  restoreSiteGoogTransCookie,
  saveScopeLang,
  triggerGoogleTranslateCombo,
  writeGoogTransCookie,
} from '../utils/languageScope';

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

export default function LanguageSwitcher({ variant = 'dropdown', scope }) {
  const resolvedScope = scope || getScopeFromPathname();
  const isAdminScope = resolvedScope === 'admin';

  const [lang, setLang] = useState(() => getSavedScopeLang(resolvedScope));
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const retryRef = useRef(null);

  const currentLang = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    setLang(getSavedScopeLang(resolvedScope));
  }, [resolvedScope]);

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
      const detail = e.detail;
      if (detail && typeof detail === 'object') {
        if (detail.scope === resolvedScope && VALID_LANG_CODES.has(detail.code)) {
          setLang(detail.code);
        }
      }
    };
    window.addEventListener('shipmate-lang-change', onLangEvent);
    return () => {
      window.removeEventListener('shipmate-lang-change', onLangEvent);
      if (retryRef.current) clearInterval(retryRef.current);
    };
  }, [resolvedScope]);

  const scheduleAdminCookieRestore = () => {
    if (!isAdminScope) return;
    // Keep public website's root googtrans cookie strictly synced to shipmate-site-lang
    // so Google Translate's internal cookie write never leaks Admin's language to the website.
    window.setTimeout(restoreSiteGoogTransCookie, 50);
    window.setTimeout(restoreSiteGoogTransCookie, 350);
    window.setTimeout(restoreSiteGoogTransCookie, 1000);
  };

  const selectLanguage = (code) => {
    if (!VALID_LANG_CODES.has(code)) return;
    setLang(code);
    setOpen(false);
    saveScopeLang(resolvedScope, code);
    applyDocumentLanguageClass(code);

    if (isAdminScope) {
      writeGoogTransCookie(code, '/admin');
    } else {
      writeGoogTransCookie(code, '/');
    }

    window.dispatchEvent(
      new CustomEvent('shipmate-lang-change', { detail: { scope: resolvedScope, code } })
    );

    if (retryRef.current) {
      clearInterval(retryRef.current);
      retryRef.current = null;
    }

    if (code === 'en') {
      const isTranslated =
        document.documentElement.classList.contains('translated-ltr') ||
        document.documentElement.classList.contains('translated-rtl');

      if (!isTranslated) {
        if (isAdminScope) restoreSiteGoogTransCookie();
        return;
      }

      const triggered = triggerGoogleTranslateCombo('en');
      if (isAdminScope) scheduleAdminCookieRestore();

      try {
        const bannerFrame = document.querySelector('iframe.goog-te-banner-frame, iframe.VIpgJd-ZVi9od-ORHb-OEVmcd');
        const restoreBtn = bannerFrame?.contentDocument?.querySelector('[id=":1.restore"], button[id*="restore"]');
        if (restoreBtn) {
          restoreBtn.click();
          if (isAdminScope) scheduleAdminCookieRestore();
          return;
        }
      } catch {
        // Cross-origin frame access ignored
      }

      if (!triggered) {
        if (isAdminScope) restoreSiteGoogTransCookie();
        window.location.reload();
      } else {
        window.setTimeout(() => {
          if (isAdminScope) restoreSiteGoogTransCookie();
          if (
            document.documentElement.classList.contains('translated-ltr') ||
            document.documentElement.classList.contains('translated-rtl')
          ) {
            window.location.reload();
          }
        }, 280);
      }
      return;
    }

    // Lazily boot Google Translate on demand if this tab started in English
    ensureGoogleTranslateReady(code);

    if (triggerGoogleTranslateCombo(code)) {
      scheduleAdminCookieRestore();
      return;
    }

    let attempts = 0;
    retryRef.current = window.setInterval(() => {
      attempts += 1;
      if (triggerGoogleTranslateCombo(code) || attempts >= 24) {
        clearInterval(retryRef.current);
        retryRef.current = null;
        scheduleAdminCookieRestore();
      }
    }, 250);
  };

  // Compact horizontal pill group with Flags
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
            title={`Switch language to ${item.name}`}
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
        aria-label={`${isAdminScope ? 'Admin' : 'Website'} language: ${currentLang.name}. Switch languages`}
        title="Switch Languages"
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
        <div
          className="lang-menu"
          role="menu"
          aria-label={isAdminScope ? 'Select admin dashboard language' : 'Select website language'}
        >
          <div className="lang-menu-head">Switch Languages</div>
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
