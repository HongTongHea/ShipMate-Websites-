import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SEARCH_INDEX } from '../data/shipmateData';
import { SearchIcon } from './Icons';

export default function SearchModal({ open, onClose }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      const t = setTimeout(() => inputRef.current?.focus(), 40);
      return () => {
        clearTimeout(t);
        document.body.style.overflow = '';
      };
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_INDEX.slice(0, 7);
    return SEARCH_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Search ShipMate"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-head">
          <div className="search-input-wrap">
            <SearchIcon color="#64748B" size={18} />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services, HazDox, SDS, DOT 49 CFR, forms, training..."
              autoComplete="off"
            />
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close search">
            &times;
          </button>
        </div>

        <div className="modal-body">
          {matches.length === 0 ? (
            <p className="text-muted" style={{ padding: '18px 8px', textAlign: 'center' }}>
              No matching ShipMate pages or resources found for &ldquo;<strong>{query}</strong>&rdquo;.
            </p>
          ) : (
            matches.map((item) => (
              <Link key={item.to} className="search-result-item" to={item.to} onClick={onClose}>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.desc}</span>
                </div>
                <span className="search-badge">{item.category}</span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
