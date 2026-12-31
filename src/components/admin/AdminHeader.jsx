import { Link } from 'react-router-dom';
import { CancelIcon, ExternalIcon, MenuIcon, MoonIcon, SunIcon } from '../Icons';
import LanguageSwitcher from '../LanguageSwitcher';
import { ACTIVE_TAB_LABELS } from './adminConstants';

export default function AdminHeader({
  activeTab,
  theme,
  toggleTheme,
  mobileNavOpen = false,
  onToggleMobileNav,
}) {
  const activeLabel = ACTIVE_TAB_LABELS[activeTab] || 'Dashboard';

  return (
    <header className="adm-header">
      <div className="adm-header-left">
        <button
          type="button"
          className="adm-mobile-toggle"
          onClick={onToggleMobileNav}
          aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileNavOpen}
        >
          {mobileNavOpen ? <CancelIcon size={18} /> : <MenuIcon />}
        </button>

        <div className="adm-header-crumb" title={`Admin Portal / ${activeLabel}`}>
          <span className="adm-header-root">Admin Portal</span>
          <span className="adm-header-sep" aria-hidden="true">/</span>
          <strong>{activeLabel}</strong>
        </div>
      </div>

      <div className="adm-header-right">
        <LanguageSwitcher scope="admin" />

        <div className="adm-theme-switch" role="group" aria-label="Theme mode">
          <button
            type="button"
            className={theme === 'light' ? 'active' : ''}
            onClick={() => { if (theme !== 'light') toggleTheme(); }}
            aria-pressed={theme === 'light'}
            aria-label="Light Mode"
            title="Light Mode"
          >
            <SunIcon size={15} />
            <span>Light</span>
          </button>
          <button
            type="button"
            className={theme === 'dark' ? 'active' : ''}
            onClick={() => { if (theme !== 'dark') toggleTheme(); }}
            aria-pressed={theme === 'dark'}
            aria-label="Dark Mode"
            title="Dark Mode"
          >
            <MoonIcon size={15} />
            <span>Dark</span>
          </button>
        </div>

        <Link
          className="btn btn-outline btn-sm adm-header-site-btn"
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open Public Site"
          title="Open Public Site"
        >
          <span className="adm-header-site-label">Public Site</span>
          <ExternalIcon />
        </Link>
      </div>
    </header>
  );
}
