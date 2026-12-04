import { useState } from 'react';
import { CancelIcon, SaveIcon } from '../Icons';
import { CATEGORY_OPTIONS } from './adminConstants';

export default function LibraryFormModal({
  open,
  editingFormId,
  formState,
  setFormState,
  categories = CATEGORY_OPTIONS,
  savingCategory = false,
  onAddCategory,
  imgMode,
  setImgMode,
  pdfMode,
  setPdfMode,
  setImageFile,
  setPdfFile,
  savingForm,
  onClose,
  onSubmit,
}) {
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const handleQuickAddCategory = async () => {
    if (!newCatName.trim() || !onAddCategory) return;
    const created = await onAddCategory('library', newCatName.trim());
    if (created) {
      setFormState((prev) => ({ ...prev, category: created.value }));
      setNewCatName('');
      setAddingCat(false);
    }
  };
  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={editingFormId ? 'Edit Sample Document' : 'Add Sample Form'}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {open && (
        <div className="modal-dialog">
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                {editingFormId ? `EDIT DOCUMENT #${editingFormId}` : 'NEW LIBRARY DOCUMENT'}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                {editingFormId ? 'Edit Sample Document & PDF' : 'Add Sample Form & PDF'}
              </h3>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
              &times;
            </button>
          </div>

          <div className="modal-body">
            <form onSubmit={onSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="m-lf-title">Document Title *</label>
                <input
                  id="m-lf-title"
                  className="form-control"
                  type="text"
                  required
                  placeholder="e.g. Ground Bill of Lading"
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <label className="form-label" htmlFor="m-lf-cat">Category *</label>
                    {onAddCategory && (
                      <button
                        type="button"
                        className="adm-link-btn"
                        style={{ fontSize: '0.76rem', marginBottom: 6 }}
                        onClick={() => setAddingCat((v) => !v)}
                      >
                        {addingCat ? 'Cancel' : '+ New Category'}
                      </button>
                    )}
                  </div>
                  <select
                    id="m-lf-cat"
                    className="form-control"
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  >
                    {categories.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  {addingCat && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <input
                        className="form-control"
                        type="text"
                        placeholder="e.g. Rail / FRA"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickAddCategory();
                          }
                        }}
                        style={{ height: 36, fontSize: '0.84rem' }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={savingCategory || !newCatName.trim()}
                        onClick={handleQuickAddCategory}
                      >
                        {savingCategory ? '...' : 'Add'}
                      </button>
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="m-lf-order">Sort Order</label>
                  <input
                    id="m-lf-order"
                    className="form-control"
                    type="number"
                    value={formState.sort_order}
                    onChange={(e) => setFormState({ ...formState, sort_order: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="m-lf-meta">Regulatory Subtitle *</label>
                <input
                  id="m-lf-meta"
                  className="form-control"
                  type="text"
                  required
                  placeholder="e.g. U.S. DOT 49 CFR Surface"
                  value={formState.meta}
                  onChange={(e) => setFormState({ ...formState, meta: e.target.value })}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label className="form-label">Preview Image *</label>
                  <div className="mode-switch">
                    <button type="button" className={imgMode === 'url' ? 'active' : ''} onClick={() => setImgMode('url')}>URL</button>
                    <button type="button" className={imgMode === 'file' ? 'active' : ''} onClick={() => setImgMode('file')}>Upload File</button>
                  </div>
                </div>
                {imgMode === 'url' ? (
                  <input
                    className="form-control"
                    type="url"
                    required={!editingFormId}
                    placeholder="https://www.shipmate.com/wp-content/uploads/..."
                    value={formState.image_url}
                    onChange={(e) => setFormState({ ...formState, image_url: e.target.value })}
                  />
                ) : (
                  <input className="form-control" type="file" accept="image/*" required={!editingFormId} onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
                )}
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label className="form-label">Official PDF *</label>
                  <div className="mode-switch">
                    <button type="button" className={pdfMode === 'url' ? 'active' : ''} onClick={() => setPdfMode('url')}>URL</button>
                    <button type="button" className={pdfMode === 'file' ? 'active' : ''} onClick={() => setPdfMode('file')}>Upload PDF</button>
                  </div>
                </div>
                {pdfMode === 'url' ? (
                  <input
                    className="form-control"
                    type="url"
                    required={!editingFormId}
                    placeholder="https://www.shipmate.com/forms/sample.pdf"
                    value={formState.pdf_url}
                    onChange={(e) => setFormState({ ...formState, pdf_url: e.target.value })}
                  />
                ) : (
                  <input className="form-control" type="file" accept="application/pdf" required={!editingFormId} onChange={(e) => setPdfFile(e.target.files?.[0] || null)} />
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" className="btn btn-outline" onClick={onClose}>
                  <CancelIcon /> Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingForm}>
                  <SaveIcon /> {savingForm ? 'Saving...' : editingFormId ? 'Save Changes' : 'Insert Sample Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
