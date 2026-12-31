import { useState } from 'react';
import { CancelIcon, EditIcon, SaveIcon, TrashIcon } from '../Icons';

export default function TrainingSectionManagerModal({
  open,
  sections = [],
  countsBySection = {},
  canCreate = true,
  canEdit = true,
  canDelete = true,
  savingSection = false,
  onClose,
  onAddSection,
  onUpdateSection,
  onDeleteSection,
}) {
  const [newLabel, setNewLabel] = useState('');
  const [newOrder, setNewOrder] = useState('');
  const [newEyebrow, setNewEyebrow] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [editOrder, setEditOrder] = useState('');
  const [editEyebrow, setEditEyebrow] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const created = await onAddSection({
      label: newLabel.trim(),
      sort_order: newOrder ? Number(newOrder) : 0,
      eyebrow: newEyebrow.trim(),
      description: newDescription.trim(),
    });
    if (created) {
      setNewLabel('');
      setNewOrder('');
      setNewEyebrow('');
      setNewDescription('');
    }
  };

  const startEdit = (sec) => {
    setEditingId(sec.id ?? sec.slug);
    setEditLabel(sec.label || '');
    setEditOrder(String(sec.sort_order ?? 0));
    setEditEyebrow(sec.eyebrow || '');
    setEditDescription(sec.description || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditLabel('');
    setEditOrder('');
    setEditEyebrow('');
    setEditDescription('');
  };

  const handleSaveEdit = async (e, sec) => {
    e.preventDefault();
    if (!editLabel.trim()) return;
    const updated = await onUpdateSection(sec, {
      label: editLabel.trim(),
      sort_order: Number(editOrder) || 0,
      eyebrow: editEyebrow.trim(),
      description: editDescription.trim(),
    });
    if (updated) {
      cancelEdit();
    }
  };

  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Manage Training Sections"
      onClick={(e) => {
        if (e.target === e.currentTarget && !savingSection) onClose();
      }}
    >
      {open && (
        <div className="modal-dialog" style={{ width: 'min(660px, 100%)' }}>
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                TRAINING COURSES &amp; SYLLABI
              </span>
              <h3 style={{ margin: 0, fontSize: '1.18rem' }}>
                Manage Training Sections ({sections.length})
              </h3>
            </div>
            <button
              className="icon-btn"
              type="button"
              disabled={savingSection}
              onClick={onClose}
              aria-label="Close modal"
            >
              &times;
            </button>
          </div>

          <div className="modal-body">
            {canCreate && (
              <form onSubmit={handleAdd} style={{ marginBottom: 20 }}>
                <div className="form-grid" style={{ gridTemplateColumns: '1fr 110px', alignItems: 'end' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="ts-new-label">New Training Section Name *</label>
                    <input
                      id="ts-new-label"
                      className="form-control"
                      type="text"
                      required
                      placeholder="e.g., Environmental Management"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="ts-new-order">Order</label>
                    <input
                      id="ts-new-order"
                      className="form-control"
                      type="number"
                      min="0"
                      placeholder="Auto"
                      value={newOrder}
                      onChange={(e) => setNewOrder(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: 10, marginBottom: 0 }}>
                  <label className="form-label" htmlFor="ts-new-eyebrow">Eyebrow / Regulatory Tag (Optional)</label>
                  <input
                    id="ts-new-eyebrow"
                    className="form-control"
                    type="text"
                    placeholder="e.g., EPA • RCRA • Hazardous Waste Compliance"
                    value={newEyebrow}
                    onChange={(e) => setNewEyebrow(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginTop: 10, marginBottom: 0 }}>
                  <label className="form-label" htmlFor="ts-new-desc">Section Description (Optional)</label>
                  <textarea
                    id="ts-new-desc"
                    className="form-control"
                    rows={2}
                    placeholder="Short overview displayed under this section heading on /training"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    style={{ minHeight: 62, resize: 'vertical' }}
                  />
                </div>

                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={savingSection || !newLabel.trim()}
                  >
                    <SaveIcon /> {savingSection && editingId === null ? 'Adding...' : 'Insert Section'}
                  </button>
                </div>
              </form>
            )}

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: '0.88rem', color: 'var(--text-heading)' }}>
                  All Training Sections ({sections.length})
                </strong>
                <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                  Insert, update, reorder, or delete sections
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 340, overflowY: 'auto' }}>
                {sections.length === 0 ? (
                  <div className="card-subtle-tile text-muted" style={{ textAlign: 'center', fontSize: '0.86rem' }}>
                    No training sections yet. Add your first training section above.
                  </div>
                ) : (
                  sections.map((sec) => {
                    const slug = sec.slug || sec.value;
                    const count = countsBySection[slug] || 0;
                    const keyId = sec.id ?? slug;
                    const isEditing = editingId === keyId;

                    return (
                      <div
                        key={keyId}
                        className="card-subtle-tile"
                        style={{ padding: '12px 14px' }}
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => handleSaveEdit(e, sec)}
                            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                          >
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                              <input
                                className="form-control"
                                type="text"
                                required
                                value={editLabel}
                                onChange={(e) => setEditLabel(e.target.value)}
                                aria-label="Edit training section name"
                                placeholder="Section name"
                                style={{ flex: '1 1 220px', height: 36, fontSize: '0.86rem' }}
                              />
                              <input
                                className="form-control"
                                type="number"
                                min="0"
                                value={editOrder}
                                onChange={(e) => setEditOrder(e.target.value)}
                                aria-label="Edit sort order"
                                style={{ width: 82, height: 36, fontSize: '0.86rem' }}
                              />
                            </div>
                            <input
                              className="form-control"
                              type="text"
                              value={editEyebrow}
                              onChange={(e) => setEditEyebrow(e.target.value)}
                              aria-label="Edit eyebrow label"
                              placeholder="Eyebrow / regulatory tag (optional)"
                              style={{ height: 34, fontSize: '0.82rem' }}
                            />
                            <textarea
                              className="form-control"
                              rows={2}
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              aria-label="Edit section description"
                              placeholder="Section description shown on /training (optional)"
                              style={{ minHeight: 56, fontSize: '0.82rem', resize: 'vertical' }}
                            />
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                disabled={savingSection}
                                onClick={cancelEdit}
                              >
                                <CancelIcon /> Cancel
                              </button>
                              <button
                                type="submit"
                                className="btn btn-primary btn-sm"
                                disabled={savingSection || !editLabel.trim()}
                              >
                                <SaveIcon /> {savingSection ? 'Saving...' : 'Save'}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                            <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                              <strong style={{ color: 'var(--text-heading)', fontSize: '0.92rem', display: 'block' }}>
                                {sec.label}
                              </strong>
                              <span className="mono text-muted" style={{ fontSize: '0.73rem', display: 'block' }}>
                                #{sec.sort_order ?? 0} &bull; {slug} &bull; {count}{' '}
                                {count === 1 ? 'course' : 'courses'}
                              </span>
                              {sec.eyebrow && (
                                <span
                                  className="text-muted"
                                  style={{
                                    fontSize: '0.75rem',
                                    display: 'block',
                                    marginTop: 2,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {sec.eyebrow}
                                </span>
                              )}
                            </div>

                            <div style={{ display: 'inline-flex', gap: 6, flexShrink: 0 }}>
                              {canEdit && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={savingSection}
                                  onClick={() => startEdit(sec)}
                                >
                                  <EditIcon /> Update
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  className="btn btn-crimson btn-sm"
                                  disabled={savingSection}
                                  onClick={() => onDeleteSection({ ...sec, courseCount: count })}
                                >
                                  <TrashIcon /> Delete
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: 18,
                paddingTop: 14,
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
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
