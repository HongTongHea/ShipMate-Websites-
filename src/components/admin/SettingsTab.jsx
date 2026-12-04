import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon, BackupIcon, ExternalIcon, EyeIcon, SaveIcon } from '../Icons';

export default function SettingsTab({
  emailSettings,
  setEmailSettings,
  inquiriesCount,
  savingEmailSettings,
  testingEmail,
  backingUpDb,
  onSaveEmailSettings,
  onApplyGmailSmtpPreset,
  onSendTestEmail,
  onBackupDatabase,
  onViewInquiries,
}) {
  const [showResendKey, setShowResendKey] = useState(false);
  const resendKeyVal = String(emailSettings.resend_api_key || '').trim();
  const resendKeyLooksInvalid = Boolean(resendKeyVal) && !/^re_[A-Za-z0-9_-]{10,}$/.test(resendKeyVal);
  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Settings</h1>
          <div className="adm-topbar-sub">Email API routing, database backup &amp; portal shortcuts</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={onBackupDatabase} disabled={backingUpDb}>
            <BackupIcon /> {backingUpDb ? 'Backing up...' : 'Backup Database'}
          </button>
        </div>
      </div>

      <div className="adm-card" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: '0 0 4px' }}>HazDox&trade; Email API &amp; Real Email Redirect</h3>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Configure the destination recipient email address and optional SMTP or Resend Email API delivery settings.
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onViewInquiries}>
            View Email Inbox ({inquiriesCount})
          </button>
        </div>

        <form onSubmit={onSaveEmailSettings}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="es-recipient">Destination Recipient Email *</label>
              <input
                id="es-recipient"
                className="form-control"
                type="email"
                required
                value={emailSettings.recipient_email}
                onChange={(e) => setEmailSettings({ ...emailSettings, recipient_email: e.target.value })}
                placeholder="steve@shipmate.com"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="es-provider">Email Delivery Mode</label>
              <select
                id="es-provider"
                className="form-control"
                value={emailSettings.provider}
                onChange={(e) => setEmailSettings({ ...emailSettings, provider: e.target.value })}
              >
                <option value="mailto">Direct Email Redirect (mailto / Gmail)</option>
                <option value="smtp">Real SMTP Server (Gmail / Outlook / Custom)</option>
                <option value="resend">Resend Email API (HTTPS)</option>
              </select>
            </div>
          </div>

          {emailSettings.provider === 'smtp' && (
            <>
              <div className="adm-fp-notice" style={{ marginBottom: 14 }}>
                <strong>Gmail SMTP Setup:</strong> Host <code>smtp.gmail.com</code>, Port <code>587</code>, your full Gmail address, and a 16-character{' '}
                <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="text-green" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                  Google App Password
                </a>{' '}
                (requires 2-Step Verification enabled on your Google Account).
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="es-host">SMTP Host</label>
                  <input id="es-host" className="form-control" type="text" placeholder="smtp.gmail.com" value={emailSettings.smtp_host} onChange={(e) => setEmailSettings({ ...emailSettings, smtp_host: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="es-port">SMTP Port</label>
                  <input id="es-port" className="form-control" type="number" value={emailSettings.smtp_port} onChange={(e) => setEmailSettings({ ...emailSettings, smtp_port: Number(e.target.value) || 587 })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="es-user">Gmail / SMTP Username</label>
                  <input id="es-user" className="form-control" type="email" placeholder="you@gmail.com" value={emailSettings.smtp_user} onChange={(e) => setEmailSettings({ ...emailSettings, smtp_user: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="es-pass">Google App Password (16 chars)</label>
                  <input id="es-pass" className="form-control" type="password" placeholder="xxxx xxxx xxxx xxxx" value={emailSettings.smtp_pass} onChange={(e) => setEmailSettings({ ...emailSettings, smtp_pass: e.target.value })} />
                </div>
              </div>
            </>
          )}

          {emailSettings.provider === 'resend' && (
            <>
              <div className="adm-fp-notice" style={{ marginBottom: 14 }}>
                <strong>Resend Email API Setup:</strong> Create a free API key (starts with <code>re_</code>) at{' '}
                <a href="https://resend.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-green" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                  resend.com/api-keys
                </a>
                . For testing without a verified domain, set <strong>From Email Address</strong> to{' '}
                <code>ShipMate &lt;onboarding@resend.dev&gt;</code>.
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="es-resend">Resend API Key (starts with re_)</label>
                  <div className="adm-pass-wrap">
                    <input
                      id="es-resend"
                      className="form-control"
                      type={showResendKey ? 'text' : 'password'}
                      placeholder="re_xxxxxxxxxxxxxxxxxxxxxxxxx"
                      value={emailSettings.resend_api_key}
                      onChange={(e) => setEmailSettings({ ...emailSettings, resend_api_key: e.target.value })}
                    />
                    <button
                      type="button"
                      className="adm-pass-toggle"
                      onClick={() => setShowResendKey((v) => !v)}
                      aria-label={showResendKey ? 'Hide API key' : 'Show API key'}
                      title={showResendKey ? 'Hide API key' : 'Show API key'}
                    >
                      <EyeIcon size={17} />
                    </button>
                  </div>
                  {resendKeyLooksInvalid && (
                    <div className="text-muted" style={{ color: '#DC2626', fontSize: '0.78rem', marginTop: 6 }}>
                      This value does not look like a Resend API key (it must start with <code>re_</code>, not a URL).
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="es-from">From Email Address</label>
                  <input
                    id="es-from"
                    className="form-control"
                    type="text"
                    placeholder="ShipMate <onboarding@resend.dev>"
                    value={emailSettings.from_email}
                    onChange={(e) => setEmailSettings({ ...emailSettings, from_email: e.target.value })}
                  />
                </div>
              </div>
            </>
          )}

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 16, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(emailSettings.auto_redirect)}
              onChange={(e) => setEmailSettings({ ...emailSettings, auto_redirect: e.target.checked })}
              style={{ accentColor: 'var(--green-600)' }}
            />
            <span>Enable automatic Google Gmail redirect (<code>mail.google.com</code>) on the HazDox&trade; Inquiry form by default</span>
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingEmailSettings}>
              <SaveIcon /> {savingEmailSettings ? 'Saving...' : 'Save Email API Settings'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={onApplyGmailSmtpPreset}>
              Use Gmail SMTP Preset
            </button>
            <button type="button" className="btn btn-navy btn-sm" disabled={testingEmail} onClick={onSendTestEmail}>
              {testingEmail ? 'Sending Test...' : 'Send Test Email to Gmail'}
            </button>
          </div>
        </form>
      </div>

      <div className="adm-card">
        <h3>Portal Shortcuts</h3>
        <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 18 }}>
          Quick links to the public ShipMate website. Use the <strong>Light / Dark</strong> toggle in the dashboard header to change appearance anytime.
        </p>
        <div className="btn-group">
          <Link className="btn btn-navy" to="/">Open Public Website <ArrowIcon /></Link>
          <Link className="btn btn-outline" to="/library">Public Library <ExternalIcon /></Link>
          <Link className="btn btn-outline" to="/blog">Public Blog <ExternalIcon /></Link>
        </div>
      </div>
    </>
  );
}
