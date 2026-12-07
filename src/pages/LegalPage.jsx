import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { ArrowIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function LegalPage() {
  useDocumentTitle('Legal Services & DOT Civil Penalty Mitigation');

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgLegalEnforcement}')`, backgroundPosition: 'center 38%' }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb"><Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span> <span>Legal Services</span></div>
          <span className="eyebrow eyebrow-dark">Enforcement Defense &amp; Special Permits</span>
          <h1>Legal Support &amp; DOT Penalty Mitigation</h1>
          <p className="lead">
            Proven technical representation in U.S. DOT, FAA, PHMSA, FMCSA, FRA, and USCG civil penalty actions,
            Special Permit applications, and Expert Witness proceedings.
          </p>
          <div className="btn-group" style={{ marginTop: 24 }}>
            <Link className="btn btn-crimson btn-lg" to="/contact">Urgent Penalty Consultation <ArrowIcon /></Link>
            <a className="btn btn-outline-light btn-lg" href={PORTALS.legalDb} target="_blank" rel="noopener noreferrer">
              Legal Professionals Login <ExternalIcon />
            </a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal
            className="cta-band"
            style={{ marginBottom: 56, background: 'linear-gradient(125deg, var(--navy-950) 0%, #5B121B 100%)' }}
          >
            <div>
              <span className="eyebrow eyebrow-dark" style={{ marginBottom: 10 }}>Verified Track Record</span>
              <h2>185+ DOT HMR Civil Penalty Actions Mitigated or Dismissed</h2>
              <p>
                Including a landmark FAA hazardous materials enforcement action successfully mitigated from{' '}
                <strong style={{ color: '#FCA5A5' }}>$860,000</strong> down to{' '}
                <strong style={{ color: '#86EFAC' }}>$0.00</strong> through rigorous technical analysis and corrective compliance programming.
              </p>
            </div>
            <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 'var(--radius-lg)', padding: '22px 30px', flexShrink: 0 }}>
              <div className="mono" style={{ fontSize: '0.78rem', color: '#FCA5A5', textDecoration: 'line-through' }}>$860,000 Proposed</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.6rem', fontWeight: 800, color: '#86EFAC', lineHeight: 1.1 }}>$0.00</div>
              <div style={{ fontSize: '0.8rem', color: '#E2E8F0', marginTop: 4 }}>FAA Penalty Result</div>
            </div>
          </Reveal>

          <Reveal className="grid-3">
            <div className="card">
              <div className="icon-box crimson"><strong>01</strong></div>
              <h3>Civil Penalty Mitigation</h3>
              <p className="text-muted">Technical defense and settlement support for Notices of Probable Violation (NOPV) issued by FAA, PHMSA, FMCSA, FRA, and U.S. Coast Guard. Over 185 enforcement actions mitigated or dismissed.</p>
            </div>
            <div className="card">
              <div className="icon-box"><strong>02</strong></div>
              <h3>Special Permits &amp; Approvals</h3>
              <p className="text-muted">Preparation, engineering justification, and agency liaison for U.S. DOT Special Permits (formerly Exemptions), Competent Authority Approvals (CAA), and Canadian Permits for Equivalency of Safety.</p>
            </div>
            <div className="card">
              <div className="icon-box green"><strong>03</strong></div>
              <h3>Expert Witness Testimony</h3>
              <p className="text-muted">Authoritative regulatory research, technical case evaluation, depositions, and courtroom expert witness testimony supporting corporate counsel in hazardous materials litigation.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow eyebrow-navy">For Attorneys &amp; Corporate Counsel</span>
              <h2>Partnering With Legal Teams Nationwide</h2>
              <p className="lead">
                ShipMate works directly alongside your in-house or outside legal counsel to verify regulatory
                applicability, audit evidentiary records, implement corrective training/documentation, and present
                compelling technical mitigation packages.
              </p>
              <div className="btn-group" style={{ marginTop: 24 }}>
                <a className="btn btn-navy" href="tel:+13103703600">Call +1 (310) 370-3600</a>
                <a className="btn btn-outline" href={PORTALS.legalDb} target="_blank" rel="noopener noreferrer">
                  Special Permits Database <ExternalIcon />
                </a>
              </div>
            </div>
            <div className="split-media">
              <div className="media-frame">
                <img src={IMAGES.serviceLegal} alt="U.S. legal and regulatory compliance representation" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
