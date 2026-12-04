import { useState } from 'react';
import { CancelIcon, SaveIcon, TrashIcon } from '../Icons';

export default function CategoryManagerModal({
  scope,
  categories,
  countsByCategory,
  canCreate = true,
  canDelete = true,
  savingCategory,
  onClose,
  onAddCategory,
  onDeleteCategory,
}) {
  const [label, setLabel] = useState('');
  const [shortLabel, setShortLabel] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const isLibrary = scope === 'library';
  const open = scope === 'library' || scope === 'blog';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!label.trim()) return;
    const created = await onAddCategory(scope, label.trim(), shortLabel.trim());
    if (created) {
      setLabel('');
      setShortLabel('');
    }
  };

  const handleRemove = async (cat) => {
    if (!cat.id) return;
    setDeletingId(cat.id);
    try {
      await onDeleteCategory(cat);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={isLibrary ? 'Manage Library Categories' : 'Manage Blog Categories'}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {open && (
        <div className="modal-dialog" style={{ width: 'min(540px, 100%)' }}>
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                {isLibrary ? 'LIBRARY FORMS CATEGORIES' : 'BLOG POSTS CATEGORIES'}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.18rem' }}>
                {isLibrary ? 'Manage Library Categories' : 'Manage Blog Categories'}
              </h3>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
              &times;
            </button>
          </div>

          <div className="modal-body">
            {canCreate && (
              <form onSubmit={handleSubmit} style={{ marginBottom: 20 }}>
              <div className="form-grid" style={{ alignItems: 'end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="cat-new-label">New Category Name *</label>
                  <input
                    id="cat-new-label"
                    className="form-control"
                    type="text"
                    required
                    placeholder={isLibrary ? 'e.g. Rail / FRA' : 'e.g. Training Tips'}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="cat-new-short">Short Chart Label (Optional)</label>
                  <input
                    id="cat-new-short"
                    className="form-control"
                    type="text"
                    maxLength={14}
                    placeholder={isLibrary ? 'e.g. Rail' : 'e.g. Tips'}
                    value={shortLabel}
                    onChange={(e) => setShortLabel(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingCategory || !label.trim()}>
                  <SaveIcon /> {savingCategory ? 'Adding...' : 'Add Category'}
                </button>
              </div>
              </form>
            )}

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: '0.88rem', color: 'var(--text-heading)' }}>
                  Current Categories ({categories.length})
                </strong>
                <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                  Categories in use cannot be deleted
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
                {categories.map((cat) => {
                  const usedCount = countsByCategory[cat.value] || 0;
                  const isDeletable = Boolean(cat.id) && usedCount === 0;
                  return (
                    <div
                      key={cat.value}
                      className="card-subtle-tile"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '10px 14px',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ color: 'var(--text-heading)', fontSize: '0.9rem', display: 'block' }}>
                          {cat.label}
                        </strong>
                        <span className="mono text-muted" style={{ fontSize: '0.73rem' }}>
                          {cat.value} &bull; {usedCount} {isLibrary ? (usedCount === 1 ? 'form' : 'forms') : (usedCount === 1 ? 'post' : 'posts')}
                        </span>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-crimson btn-sm"
                          disabled={!isDeletable || deletingId === cat.id}
                          title={
                            !cat.id
                              ? 'Deploy updated API to delete categories'
                              : usedCount > 0
                                ? `Used by ${usedCount} item(s)`
                                : `Delete ${cat.label}`
                          }
                          onClick={() => handleRemove(cat)}
                        >
                          <TrashIcon /> {deletingId === cat.id ? 'Deleting...' : 'Delete'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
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
