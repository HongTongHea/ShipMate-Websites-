import { useState } from 'react';
import { CancelIcon, EditIcon, SaveIcon, SectorIcon, TrashIcon } from '../Icons';

export default function IndustryManagerModal({
  open,
  industries = [],
  countsByIndustry = {},
  canCreate = true,
  canEdit = true,
  canDelete = true,
  savingIndustry = false,
  onClose,
  onAddIndustry,
  onUpdateIndustry,
  onDeleteIndustry,
}) {
  const [newLabel, setNewLabel] = useState('');
  const [newOrder, setNewOrder] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [editOrder, setEditOrder] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const created = await onAddIndustry(newLabel.trim(), newOrder ? Number(newOrder) : 0);
    if (created) {
      setNewLabel('');
      setNewOrder('');
    }
  };

  const startEdit = (ind) => {
    setEditingId(ind.id);
    setEditLabel(ind.label || ind.sector || '');
    setEditOrder(String(ind.sort_order ?? 0));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditLabel('');
    setEditOrder('');
  };

  const handleSaveEdit = async (e, ind) => {
    e.preventDefault();
    if (!editLabel.trim()) return;
    const updated = await onUpdateIndustry(ind, editLabel.trim(), Number(editOrder) || 0);
    if (updated) {
      cancelEdit();
    }
  };

  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Manage All Industries"
      onClick={(e) => {
        if (e.target === e.currentTarget && !savingIndustry) onClose();
      }}
    >
      {open && (
        <div className="modal-dialog" style={{ width: 'min(620px, 100%)' }}>
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                SAMPLE CLIENT LIST
              </span>
              <h3 style={{ margin: 0, fontSize: '1.18rem' }}>
                Manage All Industries ({industries.length})
              </h3>
            </div>
            <button
              className="icon-btn"
              type="button"
              disabled={savingIndustry}
              onClick={onClose}
              aria-label="Close modal"
            >
              &times;
            </button>
          </div>

          <div className="modal-body">
            {canCreate && (
              <form onSubmit={handleAdd} style={{ marginBottom: 20 }}>
                <div className="form-grid" style={{ gridTemplateColumns: '1fr 120px', alignItems: 'end' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="ind-new-label">New Industry Name *</label>
                    <input
                      id="ind-new-label"
                      className="form-control"
                      type="text"
                      required
                      placeholder="e.g., Energy & Utilities"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="ind-new-order">Order</label>
                    <input
                      id="ind-new-order"
                      className="form-control"
                      type="number"
                      min="0"
                      placeholder="Auto"
                      value={newOrder}
                      onChange={(e) => setNewOrder(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={savingIndustry || !newLabel.trim()}
                  >
                    <SaveIcon /> {savingIndustry && editingId === null ? 'Adding...' : 'Insert Industry'}
                  </button>
                </div>
              </form>
            )}

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: '0.88rem', color: 'var(--text-heading)' }}>
                  All Industries ({industries.length})
                </strong>
                <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                  Rename, reorder, or remove industries
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 330, overflowY: 'auto' }}>
                {industries.length === 0 ? (
                  <div className="card-subtle-tile text-muted" style={{ textAlign: 'center', fontSize: '0.86rem' }}>
                    No industries yet. Add your first industry above.
                  </div>
                ) : (
                  industries.map((ind) => {
                    const slug = ind.slug || ind.value;
                    const count = countsByIndustry[slug] || 0;
                    const isEditing = editingId === ind.id;

                    return (
                      <div
                        key={ind.id || slug}
                        className="card-subtle-tile"
                        style={{
                          padding: '10px 14px',
                        }}
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => handleSaveEdit(e, ind)}
                            style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
                          >
                            <input
                              className="form-control"
                              type="text"
                              required
                              value={editLabel}
                              onChange={(e) => setEditLabel(e.target.value)}
                              aria-label="Edit industry name"
                              style={{ flex: '1 1 200px', height: 36, fontSize: '0.86rem' }}
                            />
                            <input
                              className="form-control"
                              type="number"
                              min="0"
                              value={editOrder}
                              onChange={(e) => setEditOrder(e.target.value)}
                              aria-label="Edit sort order"
                              style={{ width: 78, height: 36, fontSize: '0.86rem' }}
                            />
                            <button
                              type="submit"
                              className="btn btn-primary btn-sm"
                              disabled={savingIndustry || !editLabel.trim()}
                            >
                              <SaveIcon /> {savingIndustry ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled={savingIndustry}
                              onClick={cancelEdit}
                            >
                              <CancelIcon /> Cancel
                            </button>
                          </form>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                              <span
                                className="sector-icon-badge"
                                style={{ width: 32, height: 32, flexShrink: 0 }}
                                aria-hidden="true"
                              >
                                <SectorIcon id={slug} size={16} />
                              </span>
                              <div style={{ minWidth: 0 }}>
                                <strong style={{ color: 'var(--text-heading)', fontSize: '0.9rem', display: 'block' }}>
                                  {ind.label}
                                </strong>
                                <span className="mono text-muted" style={{ fontSize: '0.73rem' }}>
                                  #{ind.sort_order ?? 0} &bull; {slug} &bull; {count} {count === 1 ? 'client' : 'clients'}
                                </span>
                              </div>
                            </div>

                            <div style={{ display: 'inline-flex', gap: 6, flexShrink: 0 }}>
                              {canEdit && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={savingIndustry}
                                  onClick={() => startEdit(ind)}
                                >
                                  <EditIcon /> Update
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  className="btn btn-crimson btn-sm"
                                  disabled={savingIndustry}
                                  onClick={() => onDeleteIndustry({ ...ind, clientCount: count })}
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
