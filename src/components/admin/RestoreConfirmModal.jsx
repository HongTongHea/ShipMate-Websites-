import { CancelIcon, RestoreIcon } from '../Icons';
import { formatBackupTimestamp, formatBytes } from './adminBackup';

export default function RestoreConfirmModal({ restoreTarget, restoring, onClose, onConfirm }) {
  const filename =
    restoreTarget?.mode === 'saved' ? restoreTarget.backup?.filename : restoreTarget?.filename;
  const sizeBytes =
    restoreTarget?.mode === 'saved' ? restoreTarget.backup?.size_bytes : restoreTarget?.sizeBytes;
  const createdAt =
    restoreTarget?.mode === 'saved' ? restoreTarget.backup?.created_at : null;

  return (
    <div
      className={`modal-backdrop${restoreTarget ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Database Restore"
      onClick={(e) => {
        if (e.target === e.currentTarget && !restoring) onClose();
      }}
    >
      {restoreTarget && (
        <div className="modal-dialog" style={{ width: 'min(500px, 100%)' }}>
          <div className="modal-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="adm-restore-icon-box">
                <RestoreIcon size={18} />
              </span>
              <h3 style={{ margin: 0, fontSize: '1.12rem' }}>Restore Database Backup?</h3>
            </div>
            <button
              className="icon-btn"
              type="button"
              disabled={restoring}
              onClick={onClose}
              aria-label="Close modal"
            >
              &times;
            </button>
          </div>

          <div className="modal-body">
            <p className="text-muted" style={{ fontSize: '0.92rem', marginBottom: 16, lineHeight: 1.55 }}>
              Restoring this backup will replace current <strong>Library Forms</strong>,{' '}
              <strong>Blog Posts</strong>, <strong>Sample Client List</strong>, <strong>Categories</strong>,{' '}
              <strong>Inquiries</strong>, <strong>Email Settings</strong>, and <strong>Staff Users</strong> with
              the records saved in the backup. Your current admin login session will stay active.
            </p>

            <div className="card-subtle-tile" style={{ marginBottom: 22 }}>
              <strong style={{ color: 'var(--text-heading)', display: 'block', wordBreak: 'break-all' }}>
                {filename}
              </strong>
              <span className="mono text-muted" style={{ fontSize: '0.76rem', display: 'block', marginTop: 4 }}>
                {createdAt ? `${formatBackupTimestamp(createdAt)} • ` : 'Uploaded SQL File • '}
                {formatBytes(sizeBytes)}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" disabled={restoring} onClick={onClose}>
                <CancelIcon /> Cancel
              </button>
              <button type="button" className="btn adm-btn-amber" disabled={restoring} onClick={onConfirm}>
                <RestoreIcon /> {restoring ? 'Restoring...' : 'Restore Database'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
