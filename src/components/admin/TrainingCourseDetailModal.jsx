import { CancelIcon, EditIcon, ExternalIcon, EyeIcon } from '../Icons';
import {
  getTrainingPdfFilename,
  prettifyTrainingSectionSlug,
  resolveTrainingPdfUrl,
} from '../../data/trainingData';
import { apiUrl } from '../../utils/api';

export default function TrainingCourseDetailModal({
  selectedCourse,
  sectionLabelMap = {},
  canEdit = true,
  onClose,
  onEdit,
}) {
  const rawPdf = selectedCourse?.pdf_url || selectedCourse?.pdf || '';
  const pdfHref = resolveTrainingPdfUrl(rawPdf, apiUrl);
  const pdfFilename = getTrainingPdfFilename(rawPdf);
  const isSafety = selectedCourse?.category === 'safety';
  const sectionLabel =
    sectionLabelMap[selectedCourse?.category] ||
    prettifyTrainingSectionSlug(selectedCourse?.category);

  return (
    <div
      className={`modal-backdrop${selectedCourse ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Training Course Syllabus Details"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {selectedCourse && (
        <div className="modal-dialog modal-lg">
          <div className="modal-head">
            <div style={{ minWidth: 0 }}>
              <h4 style={{ margin: 0 }}>{selectedCourse.title}</h4>
              <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                {selectedCourse.badge_label || 'COURSE SYLLABUS PDF'} &bull; ORDER #{selectedCourse.sort_order ?? 0}
              </span>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close">
              &times;
            </button>
          </div>

          <div className="modal-body">
            <div className="card-subtle-tile" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div className="mono text-muted" style={{ fontSize: '0.72rem', marginBottom: 4 }}>
                    TRAINING SECTION
                  </div>
                  <span
                    className="adm-badge"
                    style={{
                      display: 'inline-block',
                      background: isSafety ? 'rgba(22, 155, 80, 0.14)' : 'rgba(21, 49, 89, 0.12)',
                      color: isSafety ? 'var(--text-accent-green)' : 'var(--eyebrow-navy-text)',
                    }}
                  >
                    {sectionLabel}
                  </span>
                </div>
                <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                  <div className="mono text-muted" style={{ fontSize: '0.72rem', marginBottom: 4 }}>
                    SAVED SYLLABUS PDF
                  </div>
                  <a
                    href={pdfHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-green mono"
                    style={{ fontSize: '0.82rem', wordBreak: 'break-all', fontWeight: 600 }}
                  >
                    {pdfFilename}
                  </a>
                  <div className="mono text-muted" style={{ fontSize: '0.72rem', wordBreak: 'break-all', marginTop: 2 }}>
                    {rawPdf}
                  </div>
                </div>
              </div>
            </div>

            {pdfHref && (
              <div
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  background: 'var(--bg-alt)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 14px',
                    borderBottom: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface)',
                  }}
                >
                  <span className="mono text-muted" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                    PDF PREVIEW &bull; {pdfFilename}
                  </span>
                  <a
                    className="btn btn-primary btn-sm"
                    href={pdfHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                  >
                    <EyeIcon /> View Full PDF <ExternalIcon size={12} />
                  </a>
                </div>
                <iframe
                  title={selectedCourse.title}
                  src={`${pdfHref}#toolbar=1&navpanes=0&view=FitH`}
                  style={{ width: '100%', height: '46vh', minHeight: 340, border: 0, display: 'block', background: '#ffffff' }}
                />
              </div>
            )}
          </div>

          <div className="modal-foot" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {pdfHref && (
                <a
                  className="btn btn-primary btn-sm"
                  href={pdfHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <EyeIcon /> View Full PDF <ExternalIcon size={13} />
                </a>
              )}
              {pdfHref && (
                <a
                  className="btn btn-outline btn-sm"
                  href={pdfHref}
                  download={pdfFilename}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>{' '}
                  Download PDF
                </a>
              )}
              {canEdit && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onEdit(selectedCourse)}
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
      )}
    </div>
  );
}
