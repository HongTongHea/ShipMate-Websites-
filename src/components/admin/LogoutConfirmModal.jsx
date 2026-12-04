import { CancelIcon } from '../Icons';
import { getInitials } from './adminConstants';

export default function LogoutConfirmModal({ open, currentUser, loggingOut, onClose, onConfirm }) {
  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Sign Out"
      onClick={(e) => { if (e.target === e.currentTarget && !loggingOut) onClose(); }}
    >
      {open && (
        <div className="modal-dialog" style={{ width: 'min(440px, 100%)' }}>
          <div className="modal-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="icon-box crimson" style={{ width: 36, height: 36, marginBottom: 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </span>
              <h3 style={{ margin: 0, fontSize: '1.12rem' }}>Sign Out?</h3>
            </div>
            <button
              className="icon-btn"
              type="button"
              disabled={loggingOut}
              onClick={onClose}
              aria-label="Close modal"
            >
              &times;
            </button>
          </div>

          <div className="modal-body">
            <p className="text-muted" style={{ fontSize: '0.92rem', marginBottom: 16 }}>
              Are you sure you want to sign out of the ShipMate Admin Portal? You will need to sign in again to manage records.
            </p>

            {currentUser && (
              <div className="card-subtle-tile" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
                <div className="adm-user-avatar" style={{ background: 'var(--navy-800)' }}>
                  {getInitials(currentUser.full_name)}
                </div>
                <div style={{ minWidth: 0 }}>
                  <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{currentUser.full_name}</strong>
                  <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                    {currentUser.role}{currentUser.email ? ` • ${currentUser.email}` : ''}
                  </span>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" disabled={loggingOut} onClick={onClose}>
                <CancelIcon /> Cancel
              </button>
              <button type="button" className="btn btn-crimson" disabled={loggingOut} onClick={onConfirm}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                {loggingOut ? 'Signing Out...' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
