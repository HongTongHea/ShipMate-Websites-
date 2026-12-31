import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { openCookieSettings } from '../utils/cookieConsent';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link className="footer-brand-box" to="/">
              <img src={IMAGES.logo} alt="ShipMate, Inc." />
            </Link>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.65, color: '#CBD5E1' }}>
              Ensuring safety &amp; compliance through education. Since 1991, ShipMate, Inc. has delivered
              competitive, cost-effective dangerous goods training, consulting, legal mitigation, and
              documentation solutions for more than 5,000 clients worldwide.
            </p>
            <div className="social-row">
              <a className="social-btn" href="https://www.facebook.com/shipmatedangerousgoodstraining/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
              </a>
              <a className="social-btn" href="https://www.instagram.com/shipmate_dg/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>
              </a>
              <a className="social-btn" href="https://twitter.com/ShipMate_" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" /></svg>
              </a>
              <a className="social-btn" href="https://www.youtube.com/channel/UCbowCb4CA7LgwaIF3hX2TSQ/channels?view_as=subscriber" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" /><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="#050D19" /></svg>
              </a>
              <a className="social-btn" href="https://www.linkedin.com/company/shipmate-inc./about/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg>
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Solutions</h4>
            <ul className="footer-links">
              <li><Link to="/hazdox">HazDox&trade; Documentation</Link></li>
              <li><Link to="/training">Hazmat Training</Link></li>
              <li><Link to="/sds-compliance">SDS Compliance</Link></li>
              <li><Link to="/consulting">Compliance Consulting</Link></li>
              <li><Link to="/legal">Legal &amp; Penalty Mitigation</Link></li>
              <li><Link to="/compliance-products">Compliance Products</Link></li>
              <li><Link to="/kits">Automotive Return Kits</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Company &amp; Portals</h4>
            <ul className="footer-links">
              <li><Link to="/about">About ShipMate</Link></li>
              <li><Link to="/library">Compliance Library</Link></li>
              <li><Link to="/blog">ShipMate Blog</Link></li>
              <li><Link to="/upcoming">Upcoming Products</Link></li>
              <li><a href={PORTALS.webstore} target="_blank" rel="noopener noreferrer">ShipMate&trade; Webstore</a></li>
              <li><a href={PORTALS.university} target="_blank" rel="noopener noreferrer">ShipMate&trade; University</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Contact ShipMate, Inc.</h4>
            <ul className="footer-links">
              <li>
                780 Buckaroo Trail, Suite D<br />
                PO Box 787 (mail only)<br />
                Sisters, OR 97759-0787, USA
              </li>
              <li><a href="tel:+13103703600">Tel: +1 (310) 370-3600</a></li>
              <li>Fax: +1 (310) 370-5700</li>
              <li><a href="mailto:steve@shipmate.com">steve@shipmate.com</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; 2026 ShipMate, Inc. All rights reserved. Dangerous Goods Training &amp; Consulting.</span>
          <div style={{ display: 'flex', gap: 20 }}>
            <Link to="/admin">Admin Dashboard</Link>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <button type="button" className="footer-link-btn" onClick={openCookieSettings}>
              Cookie Settings
            </button>
            <Link to="/contact">Contact Us</Link>
            <Link to="/library">Regulatory Resources</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
