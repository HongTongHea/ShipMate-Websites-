import { prettifyTrainingSectionSlug } from '../../data/trainingData';
import { CancelIcon, DatabaseIcon, SectorIcon, TrashIcon } from '../Icons';
import { formatBackupTimestamp, formatBytes } from './adminBackup';
import { getInitials } from './adminConstants';

export default function DeleteConfirmModal({
  deleteTarget,
  deleting,
  trainingSectionLabelMap = {},
  onClose,
  onConfirm,
}) {
  return (
    <div
      className={`modal-backdrop${deleteTarget ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Delete"
      onClick={(e) => { if (e.target === e.currentTarget && !deleting) onClose(); }}
    >
      {deleteTarget && (
        <div className="modal-dialog" style={{ width: 'min(480px, 100%)' }}>
          <div className="modal-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="icon-box crimson" style={{ width: 36, height: 36, marginBottom: 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
              </span>
              <h3 style={{ margin: 0, fontSize: '1.12rem' }}>
                {deleteTarget.type === 'form'
                  ? 'Delete Sample Document?'
                  : deleteTarget.type === 'post'
                    ? 'Delete Blog Post?'
                    : deleteTarget.type === 'inquiry'
                      ? (deleteTarget.item?.inquiry_type === 'kit'
                        ? 'Delete Kit Order Inquiry?'
                        : deleteTarget.item?.inquiry_type === 'contact'
                          ? 'Delete Contact Message?'
                          : 'Delete HazDox Inquiry?')
                      : deleteTarget.type === 'backup'
                        ? 'Delete Saved Backup?'
                        : deleteTarget.type === 'client'
                          ? 'Delete Sample Client?'
                          : deleteTarget.type === 'training'
                            ? 'Delete Training Course Syllabus?'
                            : deleteTarget.type === 'training-section'
                              ? 'Delete Training Section?'
                              : deleteTarget.type === 'industry'
                                ? 'Delete Industry?'
                                : 'Delete Staff User?'}
              </h3>
            </div>
            <button className="icon-btn" type="button" disabled={deleting} onClick={onClose} aria-label="Close modal">
              &times;
            </button>
          </div>

          <div className="modal-body">
            <p className="text-muted" style={{ fontSize: '0.92rem', marginBottom: 16 }}>
              This action will permanently remove this{' '}
              {deleteTarget.type === 'form'
                ? 'sample document'
                : deleteTarget.type === 'post'
                  ? 'blog post'
                  : deleteTarget.type === 'inquiry'
                    ? 'inquiry message'
                    : deleteTarget.type === 'backup'
                      ? 'saved database backup'
                      : deleteTarget.type === 'client'
                        ? 'client from the Sample Client List'
                        : deleteTarget.type === 'training'
                          ? 'training course syllabus from Hazmat Training'
                          : deleteTarget.type === 'training-section'
                            ? (deleteTarget.item?.courseCount > 0
                              ? `training section and its ${deleteTarget.item.courseCount} assigned ${deleteTarget.item.courseCount === 1 ? 'course syllabus' : 'course syllabi'}`
                              : 'training section from Hazmat Training')
                            : deleteTarget.type === 'industry'
                          ? (deleteTarget.item?.clientCount > 0
                            ? `industry and its ${deleteTarget.item.clientCount} assigned ${deleteTarget.item.clientCount === 1 ? 'client' : 'clients'}`
                            : 'industry from All Industries')
                          : 'user account'}{' '}
              and cannot be undone.
            </p>

            <div className="card-subtle-tile" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
              {deleteTarget.type === 'form' ? (
                <>
                  <div className="admin-thumb"><img src={deleteTarget.item.src} alt={deleteTarget.item.title} /></div>
                  <div>
                    <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{deleteTarget.item.title}</strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                      #{deleteTarget.item.id} &bull; {deleteTarget.item.meta}
                    </span>
                  </div>
                </>
              ) : deleteTarget.type === 'post' ? (
                <>
                  <div className="admin-thumb" style={{ width: 64, height: 46 }}>
                    <img src={deleteTarget.item.img} alt={deleteTarget.item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{deleteTarget.item.title}</strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                      #{deleteTarget.item.id} &bull; {deleteTarget.item.author} &bull; {deleteTarget.item.date}
                    </span>
                  </div>
                </>
              ) : deleteTarget.type === 'inquiry' ? (
                <>
                  <div className="adm-user-avatar" style={{ background: 'var(--green-700)' }}>
                    {getInitials(deleteTarget.item.full_name)}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{deleteTarget.item.full_name}</strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                      {deleteTarget.item.sender_email} &bull; {deleteTarget.item.product_tier} Products
                    </span>
                  </div>
                </>
              ) : deleteTarget.type === 'backup' ? (
                <>
                  <div className="adm-user-avatar" style={{ background: '#1E293B', color: '#818CF8' }}>
                    <DatabaseIcon size={18} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ color: 'var(--text-heading)', display: 'block', wordBreak: 'break-all' }}>
                      {deleteTarget.item.filename}
                    </strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                      {formatBackupTimestamp(deleteTarget.item.created_at)} &bull; {formatBytes(deleteTarget.item.size_bytes)}
                    </span>
                  </div>
                </>
              ) : deleteTarget.type === 'client' ? (
                <>
                  <span className="sector-icon-badge" style={{ width: 38, height: 38, flexShrink: 0 }}>
                    <SectorIcon id={deleteTarget.item.sector_id} size={18} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ color: 'var(--text-heading)', display: 'block' }}>
                      {deleteTarget.item.name}
                    </strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                      {deleteTarget.item.sector_label}
                      {deleteTarget.item.website_url ? ` • ${deleteTarget.item.website_url}` : ''}
                    </span>
                  </div>
                </>
              ) : deleteTarget.type === 'training' ? (
                <>
                  <div className="adm-user-avatar" style={{ background: 'var(--green-700)', color: '#FFFFFF' }}>
                    PDF
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ color: 'var(--text-heading)', display: 'block' }}>
                      {deleteTarget.item.title}
                    </strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem', wordBreak: 'break-all' }}>
                      {trainingSectionLabelMap[deleteTarget.item.category] ||
                        prettifyTrainingSectionSlug(deleteTarget.item.category)}{' '}
                      &bull; {deleteTarget.item.badge_label || 'COURSE SYLLABUS PDF'}
                    </span>
                  </div>
                </>
              ) : deleteTarget.type === 'training-section' ? (
                <>
                  <div className="adm-user-avatar" style={{ background: 'var(--navy-800)', color: '#FFFFFF' }}>
                    SEC
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ color: 'var(--text-heading)', display: 'block' }}>
                      {deleteTarget.item.label}
                    </strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                      {deleteTarget.item.slug || deleteTarget.item.value} &bull; {deleteTarget.item.courseCount ?? 0}{' '}
                      {(deleteTarget.item.courseCount ?? 0) === 1 ? 'course' : 'courses'}
                    </span>
                  </div>
                </>
              ) : deleteTarget.type === 'industry' ? (
                <>
                  <span className="sector-icon-badge" style={{ width: 38, height: 38, flexShrink: 0 }}>
                    <SectorIcon id={deleteTarget.item.slug || deleteTarget.item.value} size={18} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ color: 'var(--text-heading)', display: 'block' }}>
                      {deleteTarget.item.label || deleteTarget.item.sector}
                    </strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                      {deleteTarget.item.slug || deleteTarget.item.value} &bull; {deleteTarget.item.clientCount ?? 0}{' '}
                      {(deleteTarget.item.clientCount ?? 0) === 1 ? 'client' : 'clients'}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="adm-user-avatar" style={{ background: 'var(--navy-800)' }}>
                    {getInitials(deleteTarget.item.full_name)}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-heading)', display: 'block' }}>{deleteTarget.item.full_name}</strong>
                    <span className="mono text-muted" style={{ fontSize: '0.76rem' }}>
                      @{deleteTarget.item.username} &bull; {deleteTarget.item.email} ({deleteTarget.item.role})
                    </span>
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" disabled={deleting} onClick={onClose}>
                <CancelIcon /> Cancel
              </button>
              <button type="button" className="btn btn-crimson" disabled={deleting} onClick={onConfirm}>
                <TrashIcon /> {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
