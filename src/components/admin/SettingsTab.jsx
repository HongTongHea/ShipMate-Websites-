import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowIcon,
  DatabaseIcon,
  DownloadIcon,
  ExternalIcon,
  HardDriveIcon,
  PlusCircleIcon,
  RestoreIcon,
  SaveIcon,
  TrashIcon,
} from '../Icons';
import { formatBackupTimestamp, formatBytes } from './adminBackup';

export default function SettingsTab({
  isAdmin = false,
  emailSettings,
  setEmailSettings,
  clientsCount = 0,
  industriesCount = 0,
  formsCount = 0,
  postsCount = 0,
  inquiriesCount = 0,
  usersCount = 0,
  dbSizeBytes = 0,
  savedBackups = [],
  loadingBackups = false,
  savingBackup = false,
  downloadingBackupId = null,
  restoringDb = false,
  savingEmailSettings,
  testingEmail,
  backingUpDb,
  backingUpClients = false,
  onSaveEmailSettings,
  onApplyGmailSmtpPreset,
  onSendTestEmail,
  onBackupDatabase,
  onBackupClients,
  onSaveBackupNow,
  onDownloadSavedBackup,
  onRestoreSavedBackup,
  onRestoreFromFile,
  onDeleteSavedBackup,
  onViewInquiries,
}) {
  const deliveryMode = emailSettings.provider === 'smtp' ? 'smtp' : 'mailto';
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && onRestoreFromFile) {
      onRestoreFromFile(file);
    }
  };

  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Settings</h1>
          <div className="adm-topbar-sub">
            {isAdmin ? 'Database backup & restore, email API routing & portal shortcuts' : 'Portal shortcuts & display preferences'}
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="adm-card adm-backup-card" style={{ marginBottom: 22 }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".sql,application/sql,text/plain"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <div className="adm-backup-head">
            <div className="adm-backup-title-wrap">
              <span className="adm-backup-icon" aria-hidden="true">
                <DatabaseIcon size={22} />
              </span>
              <div>
                <h3>Database Backup &amp; Restore</h3>
                <p>
                  Create backups of your ShipMate database, download copies, or restore from an existing backup file.
                </p>
              </div>
            </div>

            <div className="adm-backup-actions">
              <button
                type="button"
                className="adm-backup-btn adm-backup-btn-primary"
                onClick={onSaveBackupNow}
                disabled={savingBackup || restoringDb}
              >
                <PlusCircleIcon size={16} />
                <span>{savingBackup ? 'Saving Backup...' : 'Save Backup Now'}</span>
              </button>

              <button
                type="button"
                className="adm-backup-btn adm-backup-btn-neutral"
                onClick={onBackupDatabase}
                disabled={backingUpDb || restoringDb}
              >
                <DownloadIcon size={15} />
                <span>{backingUpDb ? 'Downloading...' : 'Download Backup (.sql)'}</span>
              </button>

              <button
                type="button"
                className="adm-backup-btn adm-backup-btn-neutral"
                onClick={onBackupClients}
                disabled={backingUpClients || restoringDb}
              >
                <DownloadIcon size={15} />
                <span>{backingUpClients ? 'Exporting...' : 'Client Backup (.sql)'}</span>
              </button>

              <button
                type="button"
                className="adm-backup-btn adm-backup-btn-neutral"
                onClick={() => fileInputRef.current?.click()}
                disabled={restoringDb}
              >
                <RestoreIcon size={15} />
                <span>{restoringDb ? 'Restoring...' : 'Restore from File'}</span>
              </button>
            </div>
          </div>

          <div className="adm-backup-stats">
            <div className="adm-backup-stat-tile">
              <div className="adm-backup-stat-label">
                <HardDriveIcon size={14} />
                <span>Database Size</span>
              </div>
              <div className="adm-backup-stat-value">{formatBytes(dbSizeBytes)}</div>
            </div>

            <div className="adm-backup-stat-tile">
              <div className="adm-backup-stat-label">
                <span>Clients ({industriesCount} Industries)</span>
              </div>
              <div className="adm-backup-stat-value">{clientsCount}</div>
            </div>

            <div className="adm-backup-stat-tile">
              <div className="adm-backup-stat-label">
                <span>Forms &amp; Blog</span>
              </div>
              <div className="adm-backup-stat-value">{formsCount + postsCount}</div>
            </div>

            <div className="adm-backup-stat-tile">
              <div className="adm-backup-stat-label">
                <span>Inquiries</span>
              </div>
              <div className="adm-backup-stat-value">{inquiriesCount}</div>
            </div>

            <div className="adm-backup-stat-tile">
              <div className="adm-backup-stat-label">
                <span>Staff</span>
              </div>
              <div className="adm-backup-stat-value">{usersCount}</div>
            </div>
          </div>

          <div className="adm-backup-list-section">
            <div className="adm-backup-list-title">
              Saved Backups ({savedBackups.length})
            </div>

            {loadingBackups && savedBackups.length === 0 ? (
              <div className="adm-backup-empty">Loading saved backups...</div>
            ) : savedBackups.length === 0 ? (
              <div className="adm-backup-empty">
                No saved backups yet. Click <strong>Save Backup Now</strong> to create your first snapshot.
              </div>
            ) : (
              <div className="adm-backup-list">
                {savedBackups.map((backup) => {
                  const isDownloading = downloadingBackupId === backup.id;
                  return (
                    <div className="adm-backup-item" key={backup.id}>
                      <div className="adm-backup-item-info">
                        <div className="adm-backup-filename">{backup.filename}</div>
                        <div className="adm-backup-meta">
                          {formatBackupTimestamp(backup.created_at)} &middot; {formatBytes(backup.size_bytes)}
                          {backup.counts?.sample_clients !== undefined
                            ? ` · ${backup.counts.sample_clients} clients`
                            : ''}
                        </div>
                      </div>

                      <div className="adm-backup-item-actions">
                        <button
                          type="button"
                          className="adm-backup-row-btn"
                          onClick={() => onDownloadSavedBackup(backup)}
                          disabled={isDownloading || restoringDb}
                        >
                          <DownloadIcon size={14} />
                          <span>{isDownloading ? 'Saving...' : 'Download'}</span>
                        </button>

                        <button
                          type="button"
                          className="adm-backup-row-btn restore"
                          onClick={() => onRestoreSavedBackup(backup)}
                          disabled={restoringDb}
                        >
                          <RestoreIcon size={14} />
                          <span>Restore</span>
                        </button>

                        <button
                          type="button"
                          className="adm-backup-row-btn delete"
                          onClick={() => onDeleteSavedBackup(backup)}
                          disabled={restoringDb}
                        >
                          <TrashIcon size={14} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="adm-card" style={{ marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>HazDox&trade; Email API &amp; Real Email Redirect</h3>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                Configure the destination recipient email address and optional Gmail / SMTP email delivery settings.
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
                  value={deliveryMode}
                  onChange={(e) => setEmailSettings({ ...emailSettings, provider: e.target.value })}
                >
                  <option value="mailto">Direct Email Redirect (mailto / Gmail)</option>
                  <option value="smtp">Real SMTP Server (Gmail / Outlook / Custom)</option>
                </select>
              </div>
            </div>

            {deliveryMode === 'smtp' && (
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
      )}

      <div className="adm-card">
        <h3>Portal Shortcuts</h3>
        <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 18 }}>
          Quick links to the public ShipMate website. Use the <strong>Light / Dark</strong> toggle in the dashboard header to change appearance anytime.
        </p>
        <div className="btn-group">
          <Link className="btn btn-navy" to="/">Open Public Website <ArrowIcon /></Link>
          <Link className="btn btn-outline" to="/library">Public Library <ExternalIcon /></Link>
          <Link className="btn btn-outline" to="/blog">Public Blog <ExternalIcon /></Link>
          <Link className="btn btn-outline" to="/about#clients">Public Clients <ExternalIcon /></Link>
        </div>
      </div>
    </>
  );
}
