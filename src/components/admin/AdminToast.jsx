export default function AdminToast({ toast, onDismiss }) {
  if (!toast) return null;

  return (
    <div className="adm-toast-wrap" role={toast.isError ? 'alert' : 'status'} aria-live="polite">
      <div key={toast.id} className={`adm-toast-card${toast.isError ? ' error' : ''}`}>
        <span className="adm-toast-icon" aria-hidden="true">
          {toast.isError ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          )}
        </span>
        <div className="adm-toast-body">
          <strong className="adm-toast-title">{toast.isError ? 'Action Failed' : 'Success'}</strong>
          <div className="adm-toast-msg">{toast.text}</div>
        </div>
        <button
          type="button"
          className="adm-toast-close"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <span className="adm-toast-bar" aria-hidden="true" />
      </div>
    </div>
  );
}
