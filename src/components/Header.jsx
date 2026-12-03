import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { IMAGES, MEGA_SERVICES, PORTALS } from '../data/shipmateData';
import { ChevronDownIcon, MegaServiceIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon } from './Icons';
import LanguageSwitcher from './LanguageSwitcher';

const SERVICE_PATHS = [
  '/services',
  '/training',
  '/hazdox',
  '/sds-compliance',
  '/consulting',
  '/legal',
  '/compliance-products',
  '/kits',
  '/upcoming',
];

export default function Header({ onOpenSearch }) {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeTimerRef = useRef(null);

  const isServicesActive = SERVICE_PATHS.includes(location.pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const openMega = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMegaOpen(true);
  };

  const scheduleCloseMega = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setMegaOpen(false), 200);
  };

  return (
    <>
      <header className={`site-header${scrolled ? ' scrolled' : ''}`}>
        <div className="container header-inner">
          <Link className="brand-logo" to="/" aria-label="ShipMate, Inc. Home">
            <img src={IMAGES.logo} alt="ShipMate, Inc. — Dangerous Goods Training & Consulting" />
          </Link>

          <nav className="primary-nav" aria-label="Primary Navigation">
            <div className="nav-item">
              <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/about">
                About Us
              </NavLink>
            </div>

            <div
              className={`nav-item${megaOpen ? ' open' : ''}`}
              onMouseEnter={openMega}
              onMouseLeave={scheduleCloseMega}
              onFocus={openMega}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) scheduleCloseMega();
              }}
            >
              <Link className={`nav-link${isServicesActive ? ' active' : ''}`} to="/services">
                Products &amp; Services
                <ChevronDownIcon />
              </Link>
              <div
                className="mega-dropdown"
                role="menu"
                onMouseEnter={openMega}
                onMouseLeave={scheduleCloseMega}
              >
                <div className="mega-grid">
                  {MEGA_SERVICES.map((svc) => (
                    <Link
                      key={svc.to}
                      className="mega-link"
                      to={svc.to}
                      onClick={() => setMegaOpen(false)}
                    >
                      <div className="mega-icon">
                        <MegaServiceIcon code={svc.code} />
                      </div>
                      <div>
                        <strong>{svc.title}</strong>
                        <span>{svc.desc}</span>
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="mega-footer">
                  <span className="text-muted">Need custom compliance guidance?</span>
                  <Link
                    to="/services"
                    className="text-green"
                    style={{ fontWeight: 700 }}
                    onClick={() => setMegaOpen(false)}
                  >
                    View All Products &amp; Services &rarr;
                  </Link>
                </div>
              </div>
            </div>

            <div className="nav-item">
              <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/library">
                Library
              </NavLink>
            </div>
            <div className="nav-item">
              <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/blog">
                Blog
              </NavLink>
            </div>
            <div className="nav-item">
              <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/careers">
                Careers
              </NavLink>
            </div>
            <div className="nav-item">
              <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/contact">
                Contact
              </NavLink>
            </div>
          </nav>

          <div className="header-actions">
            <button
              className="search-trigger"
              type="button"
              onClick={onOpenSearch}
              aria-label="Search site"
            >
              <SearchIcon />
              <span>Search</span>
              <kbd>&#8984;K</kbd>
            </button>

            <LanguageSwitcher />

            <button
              className="theme-toggle"
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={theme === 'dark'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <MoonIcon />
              <SunIcon />
            </button>

            <button
              className="mobile-menu-btn"
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <div
        className={`mobile-drawer${drawerOpen ? ' open' : ''}`}
        aria-hidden={!drawerOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDrawerOpen(false);
        }}
      >
        <div className="mobile-drawer-panel">
          <div className="mobile-drawer-head">
            <Link className="brand-logo" to="/" onClick={() => setDrawerOpen(false)}>
              <img src={IMAGES.logo} alt="ShipMate" style={{ height: 34 }} />
            </Link>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                className="theme-toggle"
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                aria-pressed={theme === 'dark'}
              >
                <MoonIcon size={17} />
                <SunIcon size={17} />
              </button>
              <button
                className="icon-btn"
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                &times;
              </button>
            </div>
          </div>

          <nav className="mobile-nav-list">
            <div style={{ marginBottom: 12 }}>
              <LanguageSwitcher variant="pills" />
            </div>
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/about">About Us</NavLink>
            <NavLink to="/services">Products &amp; Services</NavLink>
            <div className="mobile-sublinks">
              {MEGA_SERVICES.map((svc) => (
                <NavLink key={svc.to} to={svc.to}>
                  {svc.title}
                </NavLink>
              ))}
            </div>
            <NavLink to="/library">Compliance Library</NavLink>
            <NavLink to="/blog">Blog</NavLink>
            <NavLink to="/careers">Careers</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </nav>

          <div
            style={{
              marginTop: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              paddingTop: 16,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <a className="btn btn-primary btn-sm" href={PORTALS.hazdox} target="_blank" rel="noopener noreferrer">
              HazDox&trade; Login
            </a>
            <a className="btn btn-crimson btn-sm" href={PORTALS.autoehs} target="_blank" rel="noopener noreferrer">
              ShipMate&trade; AutoEHS&trade;
            </a>
            <a className="btn btn-navy btn-sm" href={PORTALS.university} target="_blank" rel="noopener noreferrer">
              ShipMate&trade; University
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
