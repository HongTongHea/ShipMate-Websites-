import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';

const CARRIERS = [
  'UPS Ground', 'UPS Air', 'FedEx Ground', 'FedEx Express', 'U.S. Postal Service (USPS)',
  'U.S. DOT 49 CFR', 'IMDG Code (Ocean)', 'ICAO / IATA DGR (Air)',
  'Canada’s TDGR', 'Mexico’s SCT NOMs', 'Australia’s DGR', 'EU’s ADR / RID / ADNR',
];

const MODE_OPTIONS = [
  'Air (IATA/ICAO)', 'Ocean (IMDG)', 'Surface (49 CFR)', 'UPS Ground',
  'FedEx Ground', 'USPS', 'Canada (TDGR)', 'Mexico (SCT)',
];

function buildFallbackMailto({ recipient, name, email, modes, products, message }) {
  const modeList = modes.length > 0 ? modes.join(', ') : 'Not specified';
  const subject = `HazDox™ Inquiry — ${name} (${products} Products)`;
  const body = [
    'Hello ShipMate Compliance Team,',
    '',
    'A new HazDox™ Inquiry was submitted on the ShipMate website:',
    '',
    `Full Name: ${name}`,
    `Work Email: ${email}`,
    `Modes of Transport & Carriers: ${modeList}`,
    `Approximate Hazardous Products: ${products} Products`,
    '',
    'Project Details / Message:',
    message || '(No additional message provided)',
  ].join('\n');
  return {
    recipient,
    subject,
    mailtoUrl: `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipient)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  };
}

function openGmailRedirect(gmailUrl) {
  try {
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
  } catch {
    // Ignore if popup blocked by browser policy
  }
}

export default function HazdoxPage() {
  useDocumentTitle('HazDox™ Web-Based Hazmat Documentation');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [modes, setModes] = useState([]);
  const [products, setProducts] = useState('1-10');
  const [message, setMessage] = useState('');

  const [recipientEmail, setRecipientEmail] = useState('steve@shipmate.com');
  const [openEmailClient, setOpenEmailClient] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null); // { name, inquiryId, recipient, deliveryStatus, deliveryNote, mailtoUrl, gmailUrl }

  useEffect(() => {
    let mounted = true;
    fetch(apiUrl('/api/settings/email/public'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data?.ok) {
          if (data.recipient_email) setRecipientEmail(data.recipient_email);
          if (typeof data.auto_redirect === 'boolean') setOpenEmailClient(data.auto_redirect);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const toggleMode = (m) => {
    setModes((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);

    const payload = {
      full_name: name.trim(),
      sender_email: email.trim(),
      transport_modes: modes,
      product_tier: products,
      message: message.trim(),
    };

    try {
      const res = await fetch(apiUrl('/api/inquiries/hazdox'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not submit inquiry.');
      }

      const emailInfo = data.email || buildFallbackMailto({
        recipient: recipientEmail,
        name: payload.full_name,
        email: payload.sender_email,
        modes,
        products,
        message: payload.message,
      });

      setResult({
        name: payload.full_name,
        inquiryId: data.inquiry?.id,
        recipient: emailInfo.recipient || recipientEmail,
        deliveryStatus: emailInfo.deliveryStatus || 'Email Redirect Ready',
        deliveryNote: emailInfo.deliveryNote || '',
        mailtoUrl: emailInfo.mailtoUrl,
        gmailUrl: emailInfo.gmailUrl,
      });

      setName('');
      setEmail('');
      setModes([]);
      setProducts('1-10');
      setMessage('');

      if (openEmailClient && emailInfo.gmailUrl) {
        openGmailRedirect(emailInfo.gmailUrl);
      }
    } catch (err) {
      // Fallback if API server is offline: still allow direct Gmail redirect
      const fallback = buildFallbackMailto({
        recipient: recipientEmail,
        name: payload.full_name,
        email: payload.sender_email,
        modes,
        products,
        message: payload.message,
      });
      setSubmitError(err.message || 'API server unreachable — you can still send directly via Gmail below.');
      setResult({
        name: payload.full_name,
        inquiryId: null,
        recipient: recipientEmail,
        deliveryStatus: 'Direct Gmail Fallback',
        deliveryNote: 'Open Google Gmail below to send directly.',
        mailtoUrl: fallback.mailtoUrl,
        gmailUrl: fallback.gmailUrl,
      });
      if (openEmailClient) {
        openGmailRedirect(fallback.gmailUrl);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.cargoPlaneLoading}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span> <span>HazDox&trade;</span>
          </div>
          <span className="eyebrow eyebrow-dark">Web-Based Hazmat Documentation Platform</span>
          <h1>HazDox&trade; Documentation Solutions</h1>
          <p className="lead">
            A customized web-based solution providing easy-to-use dangerous goods shipping templates, packaging
            marking &amp; labeling illustrations, SDS access, and live regulatory references for your exact product line.
          </p>
          <div className="btn-group" style={{ marginTop: 24 }}>
            <a className="btn btn-primary btn-lg" href={PORTALS.hazdox} target="_blank" rel="noopener noreferrer">
              HazDox&trade; Client Login <ExternalIcon />
            </a>
            <a className="btn btn-outline-light btn-lg" href="#hazdox-inquiry">Request Custom Quote</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Built Around Your Catalog</span>
              <h2>Eliminate Shipping Paper Errors Across Every Mode</h2>
              <p className="lead">
                Preparing compliant dangerous goods declarations and verifying package marks/labels takes specialized
                regulatory knowledge. HazDox&trade; puts product-specific, pre-verified shipping instructions at your
                warehouse team&rsquo;s fingertips.
              </p>
              <ul className="check-list">
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Ready-to-Use Templates:</strong> Accurate, pre-populated shipping papers for each SKU and transport mode.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Visual Marking &amp; Labeling Guides:</strong> Clear packaging, hazard label, and placard illustrations.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Direct Regulatory Links:</strong> Instant references to regulations, Special Permits, Competent Authority Approvals, and SOPs.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Safety &amp; Emergency Info:</strong> Integrated Safety Data Sheets (SDS), Emergency Response Information, and Chemical Response Cards.</span></li>
              </ul>
            </div>
            <div className="split-media">
              <div className="media-frame padded">
                <img src={IMAGES.hazdoxForms} alt="HazDox web-based dangerous goods forms and packaging illustrations" loading="lazy" />
              </div>
            </div>
          </Reveal>

          <Reveal className="card" style={{ marginTop: 52 }}>
            <span className="eyebrow eyebrow-navy" style={{ alignSelf: 'flex-start' }}>Supported Carriers &amp; Regulatory Regimes</span>
            <h3>Full Domestic &amp; International Coverage</h3>
            <p className="text-muted" style={{ marginBottom: 20 }}>
              HazDox&trade; is customized to match the exact parcel carriers, freight modes, and international jurisdictions your company ships into:
            </p>
            <div className="tag-cloud">
              {CARRIERS.map((c) => <span key={c} className="tag-chip mono-chip">{c}</span>)}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-alt" id="hazdox-inquiry">
        <div className="container">
          <div className="split-grid" style={{ alignItems: 'start' }}>
            <Reveal>
              <span className="eyebrow">Custom Pricing &amp; Demo</span>
              <h2>HazDox&trade; Inquiry</h2>
              <p className="lead">
                Every HazDox&trade; portal is tailored to your product count and transport modes. Complete this form or
                call us directly at <strong>+1 (310) 370-3600</strong> to request a quote and live walkthrough.
              </p>
              <div className="card" style={{ marginTop: 24 }}>
                <h4>Direct Specialist Contact</h4>
                <p className="text-muted" style={{ fontSize: '0.92rem', marginBottom: 12 }}>
                  Prefer to discuss your hazardous materials inventory directly with our engineering team?
                </p>
                <p style={{ marginBottom: 6 }}><strong>Tel:</strong> <a href="tel:+13103703600" className="text-green">+1 (310) 370-3600</a></p>
                <p style={{ marginBottom: 6 }}>
                  <strong>Email:</strong>{' '}
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&su=${encodeURIComponent('HazDox™ Inquiry')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-green"
                  >
                    {recipientEmail}
                  </a>
                </p>
                <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                  Existing subscribers can sign in anytime via{' '}
                  <a href={PORTALS.hazdox} target="_blank" rel="noopener noreferrer" className="text-green" style={{ textDecoration: 'underline' }}>
                    www.hazdox.app
                  </a>.
                </p>
              </div>
            </Reveal>

            <Reveal className="form-card">
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="hd-name">Full Name *</label>
                    <input className="form-control" id="hd-name" value={name} onChange={(e) => setName(e.target.value)} type="text" required placeholder="Jane Smith" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="hd-email">Work Email *</label>
                    <input className="form-control" id="hd-email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="jane@company.com" />
                  </div>
                </div>

                <div className="form-group">
                  <span className="form-label">Modes of Transport &amp; Carriers Required</span>
                  <div className="checkbox-grid">
                    {MODE_OPTIONS.map((m) => (
                      <label key={m} className="choice-pill">
                        <input type="checkbox" checked={modes.includes(m)} onChange={() => toggleMode(m)} /> {m}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <span className="form-label">Approximate Number of Hazardous Products</span>
                  <div className="checkbox-grid">
                    {['1-10', '11-50', '51-100', '100+'].map((tier) => (
                      <label key={tier} className="choice-pill">
                        <input type="radio" name="products" checked={products === tier} onChange={() => setProducts(tier)} /> {tier} Products
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="hd-msg">Project Details / Message</label>
                  <textarea className="form-control" id="hd-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} placeholder="Tell us about your shipping locations, special permits, or SDS needs..." />
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.84rem',
                    color: 'var(--text-muted)',
                    marginBottom: 14,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={openEmailClient}
                    onChange={(e) => setOpenEmailClient(e.target.checked)}
                    style={{ accentColor: 'var(--green-600)' }}
                  />
                  <span>
                    Redirect to Google Gmail (<code>mail.google.com</code>) to send directly to <strong style={{ color: 'var(--text-heading)' }}>{recipientEmail}</strong>
                  </span>
                </label>

                <button className="btn btn-primary btn-lg" type="submit" disabled={submitting} style={{ width: '100%' }}>
                  {submitting ? 'Submitting Inquiry...' : <>Submit HazDox&trade; Inquiry <ArrowIcon /></>}
                </button>

                {submitError && (
                  <div className="admin-toast error" style={{ marginTop: 14, marginBottom: 0 }}>
                    {submitError}
                  </div>
                )}

                {result && (
                  <div className="form-feedback show" role="status" style={{ marginTop: 14 }}>
                    <div style={{ marginBottom: 8 }}>
                      <strong>
                        Inquiry {result.inquiryId ? `#${result.inquiryId} ` : ''}Saved{result.name ? `, ${result.name}` : ''}!
                      </strong>{' '}
                      Your HazDox&trade; inquiry is logged in our system (<strong>{result.deliveryStatus}</strong>) and addressed to{' '}
                      <strong>{result.recipient}</strong>.
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                      <a className="btn btn-primary btn-sm" href={result.gmailUrl} target="_blank" rel="noopener noreferrer">
                        Open in Gmail <ExternalIcon />
                      </a>
                      <a className="btn btn-outline btn-sm" href={result.mailtoUrl}>
                        Open Mail App <ExternalIcon />
                      </a>
                    </div>
                  </div>
                )}
              </form>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
