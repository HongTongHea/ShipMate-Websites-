import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES, PORTALS } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';

function buildFallbackKitEmail({ recipient, name, email, system, notes }) {
  const subject = `Kit Order & Quote Request — ${name} (${system})`;
  const body = [
    'Hello ShipMate Automotive Kit Team,',
    '',
    'A new Automotive Return Kit Order & Quote Request was submitted on the ShipMate website:',
    '',
    `Contact Name: ${name}`,
    `Email: ${email}`,
    `Automotive System / Part Category: ${system}`,
    '',
    'Estimated Kit Quantity & Notes:',
    notes || '(No additional notes provided)',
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

export default function KitsPage() {
  useDocumentTitle('Automotive Parts Return Kits (Kit Library)');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [system, setSystem] = useState('Passenger Safety (Airbags / Pretensioners)');
  const [notes, setNotes] = useState('');

  const [recipientEmail, setRecipientEmail] = useState('steve@shipmate.com');
  const [openEmailClient, setOpenEmailClient] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);

    const payload = {
      full_name: name.trim(),
      sender_email: email.trim(),
      system,
      notes: notes.trim(),
    };

    try {
      const res = await fetch(apiUrl('/api/inquiries/kits'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not submit kit quote request.');
      }

      const emailInfo =
        data.email ||
        buildFallbackKitEmail({
          recipient: recipientEmail,
          name: payload.full_name,
          email: payload.sender_email,
          system: payload.system,
          notes: payload.notes,
        });

      setResult({
        name: payload.full_name,
        inquiryId: data.inquiry?.id,
        recipient: emailInfo.recipient || recipientEmail,
        deliveryStatus: emailInfo.deliveryStatus || 'Email Redirect Ready',
        mailtoUrl: emailInfo.mailtoUrl,
        gmailUrl: emailInfo.gmailUrl,
      });

      setName('');
      setEmail('');
      setNotes('');

      if (openEmailClient && emailInfo.gmailUrl) {
        openGmailRedirect(emailInfo.gmailUrl);
      }
    } catch (err) {
      const fallback = buildFallbackKitEmail({
        recipient: recipientEmail,
        name: payload.full_name,
        email: payload.sender_email,
        system: payload.system,
        notes: payload.notes,
      });
      setSubmitError(err.message || 'API server unreachable — you can still send directly via Gmail below.');
      setResult({
        name: payload.full_name,
        inquiryId: null,
        recipient: recipientEmail,
        deliveryStatus: 'Direct Gmail Fallback',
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
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgAutomotiveKits}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb"><Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span> <span>Automotive Return Kits</span></div>
          <span className="eyebrow eyebrow-dark">Kit Library &amp; OEM Reverse Logistics</span>
          <h1>Automotive Parts Return Kits</h1>
          <p className="lead">
            Turnkey UN/DOT hazardous materials return kits enabling automotive dealerships and OEMs to return new or
            used warranty and service parts safely and compliantly.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Built for Dealerships &amp; OEMs</span>
              <h2>Compliant Warranty &amp; Core Returns Made Simple</h2>
              <p className="lead">
                ShipMate&trade; provides automotive parts return kits for virtually any vehicle system &mdash;
                including <strong>passenger safety (airbags &amp; seatbelt pretensioners), fuel, electrical/EV
                batteries, mechanical, steering &amp; suspension systems, and after-market auto care parts</strong>.
              </p>
              <ul className="check-list">
                <li><span className="check-icon"><CheckIcon /></span><span><strong>UN/DOT Certified Packaging:</strong> Tested fiberboard outer boxes and closures rated for regulated automotive components.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Cushioning &amp; Absorbent Materials:</strong> Protective liners, spill pads, and stabilization components included.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Pre-Printed Marks &amp; Labels:</strong> Accurate UN identification numbers, hazard class diamonds, and orientation arrows.</span></li>
                <li><span className="check-icon"><CheckIcon /></span><span><strong>Shipping Papers &amp; Kit SOPs:</strong> Step-by-step packing instructions so dealership technicians pack right the first time.</span></li>
              </ul>
            </div>
            <div className="split-media">
              <div className="media-frame">
                <img src={IMAGES.serviceKits} alt="Automotive manufacturing and parts return kit systems" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-alt" id="kit-inquiry">
        <div className="container">
          <div className="split-grid" style={{ alignItems: 'start' }}>
            <Reveal>
              <span className="eyebrow eyebrow-navy">Kit Ordering &amp; SOPs</span>
              <h2>Order Return Kits or Request Custom OEM Specifications</h2>
              <p className="lead">
                Need standard dealership kits or a custom-engineered kit for a recall or warranty campaign? Submit
                your kit requirements below or call <strong>+1 (310) 370-3600</strong>.
              </p>
              <div className="card" style={{ marginTop: 20 }}>
                <h4>Automotive EHS Ecosystem &amp; Direct Contact</h4>
                <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 12 }}>
                  Combine Return Kits with our dedicated <strong>ShipMate&trade; AutoEHS&trade;</strong> training portal for dealership compliance.
                </p>
                <p style={{ marginBottom: 6 }}><strong>Tel:</strong> <a href="tel:+13103703600" className="text-green">+1 (310) 370-3600</a></p>
                <p style={{ marginBottom: 14 }}>
                  <strong>Email:</strong>{' '}
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&su=${encodeURIComponent('Kit Order & Quote Request')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-green"
                  >
                    {recipientEmail}
                  </a>
                </p>
                <a className="btn btn-crimson btn-sm" href={PORTALS.autoehs} target="_blank" rel="noopener noreferrer" style={{ alignSelf: 'flex-start' }}>
                  Open AutoEHS&trade; Portal <ExternalIcon />
                </a>
              </div>
            </Reveal>

            <Reveal className="form-card">
              <h3 style={{ marginBottom: 16 }}>Kit Order &amp; Quote Request</h3>
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="kit-name">Contact Name *</label>
                    <input className="form-control" id="kit-name" value={name} onChange={(e) => setName(e.target.value)} type="text" required placeholder="Service / Parts Manager" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="kit-email">Email *</label>
                    <input className="form-control" id="kit-email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="parts@dealership.com" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="kit-type">Automotive System / Part Category</label>
                  <select className="form-control" id="kit-type" value={system} onChange={(e) => setSystem(e.target.value)}>
                    <option>Passenger Safety (Airbags / Pretensioners)</option>
                    <option>EV / Lithium-Ion Batteries &amp; Electrical</option>
                    <option>Fuel System Components</option>
                    <option>Mechanical, Steering &amp; Suspension</option>
                    <option>After-Market Auto Care / Fluids</option>
                    <option>Custom OEM Recall / Warranty Kit</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="kit-qty">Estimated Kit Quantity &amp; Notes</label>
                  <textarea className="form-control" id="kit-qty" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Specify quantities, OEM part types, and delivery location..." />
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
                    Redirect to Google Gmail (<code>mail.google.com</code>) to send directly to{' '}
                    <strong style={{ color: 'var(--text-heading)' }}>{recipientEmail}</strong>
                  </span>
                </label>

                <button className="btn btn-primary" type="submit" disabled={submitting} style={{ width: '100%' }}>
                  {submitting ? 'Submitting Kit Request...' : <>Submit Kit Inquiry <ArrowIcon /></>}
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
                        Kit Quote {result.inquiryId ? `#${result.inquiryId} ` : ''}Saved{result.name ? `, ${result.name}` : ''}!
                      </strong>{' '}
                      Your Kit Order &amp; Quote Request is logged in our system (<strong>{result.deliveryStatus}</strong>) and addressed to{' '}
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
