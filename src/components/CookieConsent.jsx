import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  COOKIE_OPEN_EVENT,
  getCookieConsent,
  saveCookieConsent,
} from '../utils/cookieConsent';

function CookieIcon({ size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" />
      <path d="M8.5 8.5v.01" />
      <path d="M16 15.5v.01" />
      <path d="M12 12v.01" />
      <path d="M11 17v.01" />
      <path d="M7 14v.01" />
    </svg>
  );
}

export default function CookieConsent() {
  const [consent, setConsent] = useState(() => getCookieConsent());
  const [bannerVisible, setBannerVisible] = useState(() => !getCookieConsent());
  const [modalOpen, setModalOpen] = useState(false);
  const [prefs, setPrefs] = useState(() => {
    const saved = getCookieConsent();
    return {
      functional: saved ? saved.preferences.functional : true,
      analytics: saved ? saved.preferences.analytics : false,
    };
  });

  useEffect(() => {
    const handleOpenSettings = () => {
      const latest = getCookieConsent();
      setPrefs({
        functional: latest ? latest.preferences.functional : true,
        analytics: latest ? latest.preferences.analytics : false,
      });
      setModalOpen(true);
    };
    window.addEventListener(COOKIE_OPEN_EVENT, handleOpenSettings);
    return () => window.removeEventListener(COOKIE_OPEN_EVENT, handleOpenSettings);
  }, []);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  const applyConsent = (status, preferences) => {
    const saved = saveCookieConsent({ status, preferences });
    setConsent(saved);
    setPrefs({
      functional: saved.preferences.functional,
      analytics: saved.preferences.analytics,
    });
    setBannerVisible(false);
    setModalOpen(false);
  };

  const handleAcceptAll = () => {
    applyConsent('accepted', { functional: true, analytics: true });
  };

  const handleEssentialOnly = () => {
    applyConsent('essential', { functional: false, analytics: false });
  };

  const handleSaveCustom = () => {
    const status =
      prefs.functional && prefs.analytics
        ? 'accepted'
        : !prefs.functional && !prefs.analytics
          ? 'essential'
          : 'custom';
    applyConsent(status, prefs);
  };

  const handleOpenCustomize = () => {
    if (consent) {
      setPrefs({
        functional: consent.preferences.functional,
        analytics: consent.preferences.analytics,
      });
    }
    setModalOpen(true);
  };

  return (
    <>
      {bannerVisible && !modalOpen && (
        <aside
          className="cookie-banner"
          role="region"
          aria-label="Cookie consent"
        >
          <div className="cookie-banner-inner">
            <div className="cookie-banner-main">
              <div className="cookie-banner-icon">
                <CookieIcon size={22} />
              </div>
              <div className="cookie-banner-copy">
                <h2 className="cookie-banner-title">We Use Cookies</h2>
                <p className="cookie-banner-text">
                  ShipMate uses essential cookies to keep this site reliable and secure, plus optional
                  cookies to remember your theme and language preferences and improve your experience.{' '}
                  <Link to="/privacy-policy" className="cookie-policy-link">
                    Read our Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="cookie-banner-actions">
              <button
                type="button"
                className="cookie-settings-link"
                onClick={handleOpenCustomize}
              >
                Cookie Settings
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleEssentialOnly}
              >
                Essential Only
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleAcceptAll}
              >
                Accept All
              </button>
            </div>
          </div>
        </aside>
      )}

      {modalOpen && (
        <div
          className="modal-backdrop open cookie-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="modal-dialog cookie-modal-dialog">
            <div className="modal-head">
              <div className="cookie-modal-title-wrap">
                <span className="cookie-modal-badge">
                  <CookieIcon size={18} />
                </span>
                <div>
                  <h3 id="cookie-modal-title" style={{ margin: 0, fontSize: '1.12rem' }}>
                    Cookie Preferences
                  </h3>
                  <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.84rem' }}>
                    Manage how ShipMate uses cookies and local browser storage.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Close cookie preferences"
              >
                &times;
              </button>
            </div>

            <div className="modal-body cookie-modal-body">
              <p className="cookie-modal-intro">
                You can update your preferences at any time from the footer or our{' '}
                <Link
                  to="/privacy-policy"
                  className="cookie-policy-link"
                  onClick={() => setModalOpen(false)}
                >
                  Privacy Policy
                </Link>{' '}
                page.
              </p>

              <div className="cookie-option-list">
                <div className="cookie-option-item">
                  <div className="cookie-option-info">
                    <div className="cookie-option-head">
                      <strong>Strictly Necessary Cookies</strong>
                      <span className="cookie-always-badge">Always Active</span>
                    </div>
                    <p>
                      Required for core site navigation, form submissions, security protections, and
                      saving your cookie consent choice.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked="true"
                    aria-label="Strictly Necessary Cookies (Always Active)"
                    className="cookie-switch active locked"
                    disabled
                  >
                    <span className="cookie-switch-thumb" />
                  </button>
                </div>

                <div className="cookie-option-item">
                  <div className="cookie-option-info">
                    <div className="cookie-option-head">
                      <strong>Preferences &amp; Functionality</strong>
                    </div>
                    <p>
                      Remembers your light or dark theme selection and preferred display language
                      across visits.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.functional}
                    aria-label="Toggle Preferences and Functionality Cookies"
                    className={`cookie-switch${prefs.functional ? ' active' : ''}`}
                    onClick={() =>
                      setPrefs((prev) => ({ ...prev, functional: !prev.functional }))
                    }
                  >
                    <span className="cookie-switch-thumb" />
                  </button>
                </div>

                <div className="cookie-option-item">
                  <div className="cookie-option-info">
                    <div className="cookie-option-head">
                      <strong>Analytics &amp; Performance</strong>
                    </div>
                    <p>
                      Helps us understand which training, HazDox, and compliance resources are most
                      helpful so we can improve the website.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.analytics}
                    aria-label="Toggle Analytics and Performance Cookies"
                    className={`cookie-switch${prefs.analytics ? ' active' : ''}`}
                    onClick={() =>
                      setPrefs((prev) => ({ ...prev, analytics: !prev.analytics }))
                    }
                  >
                    <span className="cookie-switch-thumb" />
                  </button>
                </div>
              </div>
            </div>

            <div className="modal-foot cookie-modal-foot">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleEssentialOnly}
              >
                Essential Only
              </button>
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={handleSaveCustom}
              >
                Save Preferences
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleAcceptAll}
              >
                Accept All
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
