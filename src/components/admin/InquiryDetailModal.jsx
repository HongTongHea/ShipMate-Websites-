import { CancelIcon, ExternalIcon } from '../Icons';
import { formatDate } from './adminConstants';

export default function InquiryDetailModal({ selectedInquiry, canEdit = true, onClose, onUpdateStatus }) {
  return (
    <div
      className={`modal-backdrop${selectedInquiry ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="HazDox Inquiry Email Details"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {selectedInquiry && (
        <div className="modal-dialog" style={{ width: 'min(640px, 100%)' }}>
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                {selectedInquiry.inquiry_type === 'kit'
                  ? `KIT ORDER & QUOTE REQUEST #${selectedInquiry.id}`
                  : selectedInquiry.inquiry_type === 'contact'
                    ? `CONTACT MESSAGE #${selectedInquiry.id}`
                    : `HAZDOX™ EMAIL INQUIRY #${selectedInquiry.id}`}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.16rem' }}>{selectedInquiry.subject}</h3>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
              &times;
            </button>
          </div>
          <div className="modal-body">
            <div className="card-subtle-tile" style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem' }}>
              <div>
                <strong>From:</strong> {selectedInquiry.full_name} &lt;
                <a href={selectedInquiry.reply_gmail_url} target="_blank" rel="noopener noreferrer" className="text-green">
                  {selectedInquiry.sender_email}
                </a>
                &gt;
              </div>
              <div><strong>To:</strong> <code className="mono">{selectedInquiry.recipient_email}</code></div>
              <div><strong>Delivery:</strong> <span className="adm-pill active-pill">{selectedInquiry.email_delivery_status}</span> <span className="text-muted" style={{ fontSize: '0.78rem' }}>{selectedInquiry.email_delivery_note}</span></div>
              {selectedInquiry.inquiry_type === 'kit' ? (
                <div><strong>Automotive System / Category:</strong> {selectedInquiry.product_tier}</div>
              ) : selectedInquiry.inquiry_type === 'contact' ? (
                <div><strong>Topic:</strong> {selectedInquiry.product_tier}</div>
              ) : (
                <>
                  <div><strong>Products Tier:</strong> {selectedInquiry.product_tier} Products</div>
                  <div><strong>Modes / Carriers:</strong> {(selectedInquiry.transport_modes || []).join(', ') || 'Not specified'}</div>
                </>
              )}
              <div><strong>Received:</strong> <span className="mono">{formatDate(selectedInquiry.created_at)}</span></div>
            </div>

            <div className="form-group">
              <label className="form-label">
                {selectedInquiry.inquiry_type === 'kit'
                  ? 'Estimated Kit Quantity & Notes'
                  : selectedInquiry.inquiry_type === 'contact'
                    ? 'Message'
                    : 'Project Details / Message'}
              </label>
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-alt)',
                  whiteSpace: 'pre-wrap',
                  fontSize: '0.92rem',
                  lineHeight: 1.65,
                  minHeight: 80,
                }}
              >
                {selectedInquiry.message || '(No additional message provided)'}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a
                  className="btn btn-primary btn-sm"
                  href={selectedInquiry.gmail_thread_url || selectedInquiry.reply_gmail_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (canEdit && selectedInquiry.status !== 'Replied') onUpdateStatus(selectedInquiry.id, 'Replied');
                  }}
                >
                  Open Thread in Gmail <ExternalIcon />
                </a>
                <a
                  className="btn btn-outline btn-sm"
                  href={selectedInquiry.reply_gmail_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (canEdit && selectedInquiry.status !== 'Replied') onUpdateStatus(selectedInquiry.id, 'Replied');
                  }}
                >
                  New Gmail Compose <ExternalIcon />
                </a>
                <a
                  className="btn btn-outline btn-sm"
                  href={selectedInquiry.reply_mailto_url}
                  onClick={() => {
                    if (canEdit && selectedInquiry.status !== 'Replied') onUpdateStatus(selectedInquiry.id, 'Replied');
                  }}
                >
                  Mail App <ExternalIcon />
                </a>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
                <CancelIcon /> Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
