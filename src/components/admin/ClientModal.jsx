import { useState, useEffect } from 'react';
import { CancelIcon, SaveIcon } from '../Icons';
import { normalizeSectorSlug } from '../../utils/clientsData';

export default function ClientModal({
  open,
  editingClientId,
  clientState,
  setClientState,
  sectorOptions = [],
  savingClient = false,
  onClose,
  onSubmit,
}) {
  const [useCustomSector, setUseCustomSector] = useState(false);

  useEffect(() => {
    if (open) {
      const existsInOptions = sectorOptions.some((s) => s.value === clientState.sector_id);
      setUseCustomSector(Boolean(clientState.sector_id && !existsInOptions));
    }
  }, [open, editingClientId]);

  const handleSectorSelect = (val) => {
    if (val === '__custom__') {
      setUseCustomSector(true);
      setClientState({ ...clientState, sector_id: '', sector_label: '' });
      return;
    }
    setUseCustomSector(false);
    const match = sectorOptions.find((s) => s.value === val);
    setClientState({
      ...clientState,
      sector_id: val,
      sector_label: match?.label || val,
    });
  };

  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={editingClientId ? 'Edit Client' : 'Add Client'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !savingClient) onClose();
      }}
    >
      <div className="modal-dialog" style={{ width: 'min(560px, 100%)' }}>
        <div className="modal-head">
          <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
            {editingClientId ? 'Edit Sample Client' : 'Add New Sample Client'}
          </h3>
          <button className="icon-btn" type="button" disabled={savingClient} onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <form className="modal-body" onSubmit={onSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="cl-name">Client / Organization Name *</label>
            <input
              id="cl-name"
              className="form-control"
              type="text"
              required
              value={clientState.name}
              onChange={(e) => setClientState({ ...clientState, name: e.target.value })}
              placeholder="e.g., The Boeing Company"
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="cl-sector">Industry Sector *</label>
              <select
                id="cl-sector"
                className="form-control"
                value={useCustomSector ? '__custom__' : clientState.sector_id}
                onChange={(e) => handleSectorSelect(e.target.value)}
              >
                {sectorOptions.map((sec) => (
                  <option key={sec.value} value={sec.value}>
                    {sec.label}
                  </option>
                ))}
                <option value="__custom__">+ Custom Industry...</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="cl-order">Sort Order</label>
              <input
                id="cl-order"
                className="form-control"
                type="number"
                min="0"
                value={clientState.sort_order}
                onChange={(e) => setClientState({ ...clientState, sort_order: Number(e.target.value) || 0 })}
                placeholder="Auto"
              />
            </div>
          </div>

          {useCustomSector && (
            <div className="form-group">
              <label className="form-label" htmlFor="cl-custom-sector">Custom Industry Name *</label>
              <input
                id="cl-custom-sector"
                className="form-control"
                type="text"
                required
                value={clientState.sector_label}
                onChange={(e) => {
                  const label = e.target.value;
                  setClientState({
                    ...clientState,
                    sector_label: label,
                    sector_id: normalizeSectorSlug(label),
                  });
                }}
                placeholder="e.g., Energy & Utilities"
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="cl-url">Website URL (optional)</label>
            <input
              id="cl-url"
              className="form-control"
              type="text"
              value={clientState.website_url}
              onChange={(e) => setClientState({ ...clientState, website_url: e.target.value })}
              placeholder="https://www.boeing.com/"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
            <button type="button" className="btn btn-outline" disabled={savingClient} onClick={onClose}>
              <CancelIcon /> Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingClient}>
              <SaveIcon /> {savingClient ? 'Saving...' : editingClientId ? 'Update Client' : 'Add Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
