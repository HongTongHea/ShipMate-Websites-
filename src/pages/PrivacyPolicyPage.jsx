import { Link } from 'react-router-dom';
import { IMAGES } from '../data/shipmateData';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { openCookieSettings } from '../utils/cookieConsent';

export default function PrivacyPolicyPage() {
  useDocumentTitle('Privacy Policy');

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgPrivacySecurity}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb"><Link to="/">Home</Link> <span>/</span> <span>Privacy Policy</span></div>
          <span className="eyebrow eyebrow-dark">Data Protection &amp; Portal Security</span>
          <h1>Privacy Policy</h1>
          <p className="lead">How ShipMate, Inc. collects, uses, and protects your business contact and training information.</p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: 860 }}>
          <div className="card policy-card" style={{ padding: 40 }}>
            <h3>1. Information We Collect</h3>
            <p className="text-muted">
              ShipMate, Inc. collects contact and company details voluntarily submitted through our inquiry forms,
              training registrations (ShipMate&trade; University and AutoEHS&trade;), HazDox&trade; onboarding, and
              direct email or telephone communications.
            </p>

            <h3 style={{ marginTop: 24 }}>2. How We Use Information</h3>
            <p className="text-muted">
              We use submitted information solely to respond to compliance inquiries, prepare custom quotes, deliver
              dangerous goods training certificates, maintain client HazDox&trade; portals, and fulfill compliance
              product orders. We do not sell or rent client information to third parties.
            </p>

            <h3 style={{ marginTop: 24 }}>3. Security &amp; External Portals</h3>
            <p className="text-muted">
              Authorized client platforms including HazDox&trade;, ShipMate&trade; AutoEHS&trade;, ShipMate&trade;
              University, and the ShipMate&trade; Webstore operate over authenticated connections. Regulatory
              resource links in our Compliance Library connect to official government and standards bodies.
            </p>

            <h3 style={{ marginTop: 24 }}>4. Cookies &amp; Browser Storage</h3>
            <p className="text-muted">
              ShipMate uses strictly necessary cookies and local browser storage to support core navigation,
              form reliability, and your cookie consent choice. With your permission, we also store optional
              preference cookies (such as light/dark theme and display language) and analytics cookies to help
              improve our compliance resources.
            </p>
            <div style={{ marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={openCookieSettings}
              >
                Manage Cookie Preferences
              </button>
            </div>

            <h3 style={{ marginTop: 24 }}>5. Contact Regarding Privacy</h3>
            <p className="text-muted">
              Questions or data requests may be directed to <strong>ShipMate, Inc.</strong>, 780 Buckaroo Trail,
              Suite D, PO Box 787, Sisters, OR 97759-0787, by calling <strong>+1 (310) 370-3600</strong>, or emailing{' '}
              <a href="mailto:steve@shipmate.com" className="text-green">steve@shipmate.com</a>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
