import { CancelIcon, EditIcon, ExternalIcon } from '../Icons';
import { CATEGORY_LABEL_MAP, prettifyCategorySlug } from './adminConstants';

export default function LibraryFormDetailModal({
  selectedForm,
  categoryLabelMap = CATEGORY_LABEL_MAP,
  canEdit = true,
  onClose,
  onEdit,
}) {
  const catLabel = selectedForm
    ? categoryLabelMap[selectedForm.category] || prettifyCategorySlug(selectedForm.category)
    : '';
  return (
    <div
      className={`modal-backdrop${selectedForm ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Library Document Preview"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {selectedForm && (
        <div className="modal-dialog" style={{ width: 'min(640px, 100%)' }}>
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                LIBRARY DOCUMENT #{selectedForm.id} &bull; {catLabel}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{selectedForm.title}</h3>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
              &times;
            </button>
          </div>

          <div className="modal-body">
            <div
              style={{
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                marginBottom: 18,
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-alt)',
                padding: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                maxHeight: 340,
              }}
            >
              <img
                src={selectedForm.src || selectedForm.image_url}
                alt={selectedForm.title}
                style={{
                  maxHeight: 300,
                  maxWidth: '100%',
                  objectFit: 'contain',
                  borderRadius: 6,
                }}
              />
            </div>

            <div className="card-subtle-tile" style={{ marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem' }}>
              <div>
                <strong>Category:</strong>{' '}
                <span className="search-badge">{catLabel}</span>
              </div>
              <div>
                <strong>Regulatory Subtitle:</strong> {selectedForm.meta}
              </div>
              <div>
                <strong>Sort Order:</strong> <span className="mono">#{selectedForm.sort_order ?? 0}</span>
              </div>
              <div style={{ wordBreak: 'break-all' }}>
                <strong>PDF Link:</strong>{' '}
                <a
                  href={selectedForm.pdf || selectedForm.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-green mono"
                  style={{ fontSize: '0.78rem' }}
                >
                  {selectedForm.pdf || selectedForm.pdf_url}
                </a>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a
                  className="btn btn-primary btn-sm"
                  href={selectedForm.pdf || selectedForm.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Official PDF <ExternalIcon />
                </a>
                {canEdit && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onEdit(selectedForm)}
                  >
                    <EditIcon /> Edit
                  </button>
                )}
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
