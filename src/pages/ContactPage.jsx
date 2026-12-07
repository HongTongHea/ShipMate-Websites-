import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES } from '../data/shipmateData';
import { ArrowIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';

function buildFallbackContactEmail({ recipient, name, email, topic, message }) {
  const subject = `Contact Message — ${name} (${topic})`;
  const body = [
    'Hello ShipMate Compliance Team,',
    '',
    'A new Contact Message was submitted on the ShipMate website:',
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Topic: ${topic}`,
    '',
    'Message:',
    message || '(No message provided)',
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

export default function ContactPage() {
  useDocumentTitle('Contact Us');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Inquiry');
  const [message, setMessage] = useState('');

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
      topic,
      message: message.trim(),
    };

    try {
      const res = await fetch(apiUrl('/api/inquiries/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not send message.');
      }

      const emailInfo =
        data.email ||
        buildFallbackContactEmail({
          recipient: recipientEmail,
          name: payload.full_name,
          email: payload.sender_email,
          topic: payload.topic,
          message: payload.message,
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
      setMessage('');

      if (openEmailClient && emailInfo.gmailUrl) {
        openGmailRedirect(emailInfo.gmailUrl);
      }
    } catch (err) {
      const fallback = buildFallbackContactEmail({
        recipient: recipientEmail,
        name: payload.full_name,
        email: payload.sender_email,
        topic: payload.topic,
        message: payload.message,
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
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgContactOregon}')`, backgroundPosition: 'center 46%' }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb"><Link to="/">Home</Link> <span>/</span> <span>Contact</span></div>
          <span className="eyebrow eyebrow-dark">We&rsquo;re Ready, Let&rsquo;s Talk</span>
          <h1>Contact ShipMate, Inc.</h1>
          <p className="lead">
            Feel free to contact ShipMate at any time for quotes on HazDox&trade;, hazmat training, SDS compliance,
            consulting, compliance products, or DOT legal support.
          </p>
        </div>
      </section>

      <section className="section" id="contact-form">
        <div className="container">
          <div className="split-grid" style={{ alignItems: 'start' }}>
            <Reveal>
              <span className="eyebrow">Direct Contact Information</span>
              <h2>Headquarters &amp; Compliance Desk</h2>
              <div className="grid-2" style={{ marginTop: 20, marginBottom: 24 }}>
                <div className="card" style={{ padding: 22 }}>
                  <span className="mono text-green" style={{ fontSize: '0.75rem', marginBottom: 6 }}>PHYSICAL &amp; MAIL ADDRESS</span>
                  <h4>Sisters, Oregon HQ</h4>
                  <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                    780 Buckaroo Trail, Suite D<br />
                    PO Box 787 (Mail Only)<br />
                    Sisters, OR 97759-0787, USA
                  </p>
                </div>
                <div className="card" style={{ padding: 22 }}>
                  <span className="mono text-green" style={{ fontSize: '0.75rem', marginBottom: 6 }}>PHONE, FAX &amp; EMAIL</span>
                  <h4>Reach Us Directly</h4>
                  <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                    <strong>Tel:</strong> <a href="tel:+13103703600" className="text-green">+1 (310) 370-3600</a><br />
                    <strong>Fax:</strong> +1 (310) 370-5700<br />
                    <strong>Email:</strong>{' '}
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&su=${encodeURIComponent('ShipMate Inquiry')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green"
                    >
                      {recipientEmail}
                    </a>
                  </p>
                </div>
              </div>

              <div className="media-frame" style={{ height: 320 }}>
                <iframe
                  title="ShipMate, Inc. — 780 Buckaroo Trail, Sisters, OR"
                  src="https://maps.google.com/maps?q=780%20Buckaroo%20Trail%2C%20Sisters%2C%20OR%2097759&t=m&z=14&output=embed&iwloc=near"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </Reveal>

            <Reveal className="form-card">
              <span className="eyebrow eyebrow-navy">Send a Message</span>
              <h3 style={{ marginBottom: 18 }}>How Can We Help Your Team?</h3>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="ct-name">Name *</label>
                  <input className="form-control" id="ct-name" value={name} onChange={(e) => setName(e.target.value)} type="text" required placeholder="Your Full Name" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="ct-email">Email *</label>
                  <input className="form-control" id="ct-email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="you@company.com" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="ct-topic">Topic</label>
                  <select className="form-control" id="ct-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                    <option>General Inquiry</option>
                    <option>HazDox™ Web Documentation</option>
                    <option>Online / On-site / Webinar Training</option>
                    <option>SDS Compliance &amp; Translation</option>
                    <option>DOT Legal / Civil Penalty Mitigation</option>
                    <option>Compliance Products / Automotive Return Kits</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="ct-msg">Message *</label>
                  <textarea className="form-control" id="ct-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={5} required placeholder="Tell us about your dangerous goods compliance goals, timeline, or questions..." />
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

                <button className="btn btn-crimson btn-lg" type="submit" disabled={submitting} style={{ width: '100%' }}>
                  {submitting ? 'Sending Message...' : <>Send Message <ArrowIcon /></>}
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
                        Message {result.inquiryId ? `#${result.inquiryId} ` : ''}Saved{result.name ? `, ${result.name}` : ''}!
                      </strong>{' '}
                      Your message is logged in our system (<strong>{result.deliveryStatus}</strong>) and addressed to{' '}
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
