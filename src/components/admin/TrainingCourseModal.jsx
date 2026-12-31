import { useEffect, useState } from 'react';
import { CancelIcon, ExternalIcon, EyeIcon, SaveIcon } from '../Icons';
import {
  DEFAULT_TRAINING_SECTIONS,
  getTrainingPdfFilename,
  resolveTrainingPdfUrl,
} from '../../data/trainingData';
import { apiUrl } from '../../utils/api';

export default function TrainingCourseModal({
  open,
  editingCourseId,
  courseState,
  setCourseState,
  sections = DEFAULT_TRAINING_SECTIONS,
  pdfMode,
  setPdfMode,
  pdfFile,
  setPdfFile,
  savingCourse,
  onClose,
  onSubmit,
}) {
  const sectionList = Array.isArray(sections) && sections.length > 0 ? sections : DEFAULT_TRAINING_SECTIONS;
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');

  useEffect(() => {
    if (!pdfFile) {
      setLocalPreviewUrl('');
      return undefined;
    }
    const blobUrl = URL.createObjectURL(pdfFile);
    setLocalPreviewUrl(blobUrl);
    return () => {
      URL.revokeObjectURL(blobUrl);
    };
  }, [pdfFile]);

  const currentPdfHref = resolveTrainingPdfUrl(courseState.pdf_url, apiUrl);
  const currentPdfName = getTrainingPdfFilename(courseState.pdf_url);

  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={editingCourseId ? 'Edit Training Course Syllabus' : 'Add Training Course Syllabus'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !savingCourse) onClose();
      }}
    >
      {open && (
        <div className="modal-dialog modal-lg">
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                {editingCourseId ? `EDIT COURSE #${editingCourseId}` : 'NEW TRAINING SYLLABUS'}
              </span>
              <h4 style={{ margin: 0 }}>
                {editingCourseId ? 'Edit Training Course & Upload PDF' : 'Add New Training Course Syllabus'}
              </h4>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close" disabled={savingCourse}>
              &times;
            </button>
          </div>
          <div className="modal-body">
            <form onSubmit={onSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="tc-title">Course Title *</label>
                <input
                  id="tc-title"
                  className="form-control"
                  type="text"
                  required
                  placeholder="e.g., DOT General Awareness & Familiarization"
                  value={courseState.title}
                  onChange={(e) => setCourseState({ ...courseState, title: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="tc-cat">Training Section *</label>
                  <select
                    id="tc-cat"
                    className="form-control"
                    value={courseState.category}
                    onChange={(e) => setCourseState({ ...courseState, category: e.target.value })}
                  >
                    {sectionList.map((sec) => {
                      const slug = sec.slug || sec.value;
                      return (
                        <option key={slug} value={slug}>
                          {sec.label}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="tc-order">Display Order</label>
                  <input
                    id="tc-order"
                    className="form-control"
                    type="number"
                    min="0"
                    value={courseState.sort_order}
                    onChange={(e) => setCourseState({ ...courseState, sort_order: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="tc-badge">Card Badge Label</label>
                <input
                  id="tc-badge"
                  className="form-control"
                  type="text"
                  placeholder="COURSE SYLLABUS PDF"
                  value={courseState.badge_label}
                  onChange={(e) => setCourseState({ ...courseState, badge_label: e.target.value })}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <label className="form-label" style={{ margin: 0 }}>Course Syllabus PDF *</label>
                  <div className="mode-switch">
                    <button
                      type="button"
                      className={pdfMode === 'file' ? 'active' : ''}
                      onClick={() => setPdfMode('file')}
                    >
                      Upload PDF
                    </button>
                    <button
                      type="button"
                      className={pdfMode === 'url' ? 'active' : ''}
                      onClick={() => setPdfMode('url')}
                    >
                      PDF URL
                    </button>
                  </div>
                </div>

                {pdfMode === 'file' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {editingCourseId && currentPdfHref && !pdfFile && (
                      <div
                        className="card-subtle-tile"
                        style={{
                          padding: '12px 14px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div className="mono text-muted" style={{ fontSize: '0.7rem', marginBottom: 2 }}>
                            CURRENT SAVED PDF
                          </div>
                          <div style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-heading)', wordBreak: 'break-all' }}>
                            {currentPdfName}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <a
                            href={currentPdfHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                          >
                            <EyeIcon /> View Full PDF <ExternalIcon size={11} />
                          </a>
                        </div>
                      </div>
                    )}

                    <label
                      htmlFor="tc-pdf-file"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        padding: '18px 16px',
                        borderRadius: 'var(--radius-md)',
                        border: '1.5px dashed var(--border-strong)',
                        background: 'var(--bg-alt)',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--text-accent-green)' }} aria-hidden="true">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                      <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-heading)' }}>
                        {pdfFile
                          ? `Selected: ${pdfFile.name}`
                          : editingCourseId
                            ? 'Click to Upload New / Replacement PDF File'
                            : 'Click to Upload Course Syllabus PDF File'}
                      </span>
                      <span className="mono text-muted" style={{ fontSize: '0.73rem' }}>
                        {editingCourseId
                          ? 'Leave empty to keep the current saved PDF • Max 1.5 MB (.pdf)'
                          : 'PDF format only (.pdf) • Stored directly in database • Max 1.5 MB'}
                      </span>
                      <input
                        id="tc-pdf-file"
                        className="form-control"
                        type="file"
                        accept="application/pdf,.pdf"
                        required={!editingCourseId && !courseState.pdf_url && !pdfFile}
                        onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                        style={{ marginTop: 6, maxWidth: 360 }}
                      />
                    </label>

                    {pdfFile && (
                      <div
                        className="card-subtle-tile"
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          borderColor: 'var(--text-accent-green)',
                        }}
                      >
                        <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-accent-green)', fontWeight: 600 }}>
                          Ready to upload: {pdfFile.name} ({Math.max(1, Math.round(pdfFile.size / 1024))} KB)
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          {localPreviewUrl && (
                            <a
                              href={localPreviewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-outline btn-sm"
                              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                            >
                              <EyeIcon /> Preview PDF
                            </a>
                          )}
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                            onClick={() => setPdfFile(null)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <input
                      className="form-control"
                      type="text"
                      required={!editingCourseId}
                      placeholder="/pdfs/training/HM_awareness.pdf or https://..."
                      value={courseState.pdf_url}
                      onChange={(e) => setCourseState({ ...courseState, pdf_url: e.target.value })}
                    />
                    <div className="mono text-muted" style={{ fontSize: '0.73rem', marginTop: 6 }}>
                      Supports local saved paths (e.g. /pdfs/training/HM_awareness.pdf) or full https:// PDF links.
                    </div>
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  marginTop: 22,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <button type="button" className="btn btn-outline" onClick={onClose} disabled={savingCourse}>
                  <CancelIcon /> Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingCourse}>
                  <SaveIcon /> {savingCourse ? 'Saving...' : editingCourseId ? 'Save Changes' : 'Create Course Syllabus'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
