import { Link } from 'react-router-dom';
import { ExternalIcon, EyeIcon, RefreshIcon, SearchIcon, TrashIcon } from '../Icons';
import AdminTablePagination, { useTablePagination } from './AdminTablePagination';
import { formatDate } from './adminConstants';

export default function InquiriesTab({
  isAdmin = false,
  canEdit = true,
  canDelete = true,
  inquiries,
  filteredInquiries,
  emailSettings,
  inquiryTypeFilter,
  setInquiryTypeFilter,
  inquiryStatusFilter,
  setInquiryStatusFilter,
  inquirySearch,
  setInquirySearch,
  loading,
  onOpenSettings,
  onRefresh,
  onUpdateStatus,
  onSelectInquiry,
  onDeleteInquiry,
}) {
  const pagination = useTablePagination(filteredInquiries, 10);

  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Email Inquiries</h1>
          <div className="adm-topbar-sub">
            Incoming HazDox&trade;, Kit Quote &amp; Contact inquiries &bull; Target email:{' '}
            <strong style={{ color: 'var(--text-heading)' }}>{emailSettings.recipient_email}</strong>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* <Link to="/hazdox#hazdox-inquiry" className="btn btn-primary btn-sm">
            HazDox Form <ExternalIcon />
          </Link>
          <Link to="/kits#kit-inquiry" className="btn btn-navy btn-sm">
            Kit Quote Form <ExternalIcon />
          </Link>
          <Link to="/contact#contact-form" className="btn btn-crimson btn-sm">
            Contact Form <ExternalIcon />
          </Link> */}
          {isAdmin && (
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpenSettings}>
              Email API Settings
            </button>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={onRefresh} disabled={loading}>
            <RefreshIcon spinning={loading} /> {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="admin-table-wrap">
        <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Email Inbox ({filteredInquiries.length} of {inquiries.length})</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              className="form-control"
              style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }}
              value={inquiryTypeFilter}
              onChange={(e) => setInquiryTypeFilter(e.target.value)}
              aria-label="Filter inquiry source"
            >
              <option value="all">All Forms ({inquiries.length})</option>
              <option value="hazdox">HazDox™ Inquiry ({inquiries.filter((i) => (i.inquiry_type || 'hazdox') === 'hazdox').length})</option>
              <option value="kit">Kit Order &amp; Quote ({inquiries.filter((i) => i.inquiry_type === 'kit').length})</option>
              <option value="contact">Contact Message ({inquiries.filter((i) => i.inquiry_type === 'contact').length})</option>
            </select>
            <select
              className="form-control"
              style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }}
              value={inquiryStatusFilter}
              onChange={(e) => setInquiryStatusFilter(e.target.value)}
              aria-label="Filter inquiry status"
            >
              <option value="all">All Statuses ({inquiries.length})</option>
              <option value="New">New ({inquiries.filter((i) => i.status === 'New').length})</option>
              <option value="Reviewed">Reviewed ({inquiries.filter((i) => i.status === 'Reviewed').length})</option>
              <option value="Replied">Replied ({inquiries.filter((i) => i.status === 'Replied').length})</option>
            </select>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                <SearchIcon size={14} />
              </span>
              <input
                className="form-control"
                type="search"
                placeholder="Search sender, email, message..."
                value={inquirySearch}
                onChange={(e) => setInquirySearch(e.target.value)}
                style={{ height: 38, paddingLeft: 32, width: 220, fontSize: '0.84rem' }}
              />
            </div>
          </div>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Sender &amp; Email</th>
                <th>Form &amp; Details</th>
                <th>Delivery</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 44 }} className="text-muted">
                    No email inquiries yet. Submissions from <Link to="/hazdox#hazdox-inquiry" className="text-green" style={{ fontWeight: 600 }}>/hazdox</Link>,{' '}
                    <Link to="/kits#kit-inquiry" className="text-green" style={{ fontWeight: 600 }}>/kits</Link>, and{' '}
                    <Link to="/contact#contact-form" className="text-green" style={{ fontWeight: 600 }}>/contact</Link> will appear here automatically.
                  </td>
                </tr>
              ) : (
                pagination.pageItems.map((inq, idx) => (
                  <tr key={inq.id}>
                    <td className="mono text-muted">#{pagination.startIndex + idx + 1}</td>
                    <td>
                      <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>{inq.full_name}</strong>
                      <a
                        href={inq.reply_gmail_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mono text-green"
                        style={{ fontSize: '0.76rem', display: 'block' }}
                        title={`Compose reply in Gmail to ${inq.sender_email}`}
                      >
                        {inq.sender_email}
                      </a>
                      <span className="text-muted" style={{ fontSize: '0.76rem', display: 'block', maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {inq.message || '(No message provided)'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`adm-pill ${inq.inquiry_type === 'kit'
                          ? 'role-pill'
                          : inq.inquiry_type === 'contact'
                            ? 'inactive-pill'
                            : 'active-pill'
                          }`}
                        style={{ display: 'inline-block', marginBottom: 4, marginRight: 6 }}
                      >
                        {inq.inquiry_type === 'kit' ? 'Kit Quote' : inq.inquiry_type === 'contact' ? 'Contact' : 'HazDox™'}
                      </span>
                      <span className="search-badge" style={{ marginBottom: 4, display: 'inline-block' }}>
                        {inq.inquiry_type === 'hazdox' || !inq.inquiry_type ? `${inq.product_tier} Products` : inq.product_tier}
                      </span>
                      {(inq.inquiry_type === 'hazdox' || !inq.inquiry_type) && (
                        <div className="text-muted" style={{ fontSize: '0.75rem', maxWidth: 180 }}>
                          {(inq.transport_modes || []).length > 0 ? inq.transport_modes.join(', ') : 'No modes selected'}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="adm-pill active-pill" style={{ display: 'inline-block', marginBottom: 3, whiteSpace: 'nowrap' }}>
                        {inq.email_delivery_status}
                      </span>
                      <div className="mono text-muted" style={{ fontSize: '0.71rem' }}>
                        To: {inq.recipient_email}
                      </div>
                      <div className="mono text-muted" style={{ fontSize: '0.69rem' }}>
                        {formatDate(inq.created_at)}
                      </div>
                    </td>
                    <td>
                      <select
                        className="form-control"
                        style={{ height: 32, padding: '0 6px', fontSize: '0.77rem', width: 96 }}
                        value={inq.status}
                        disabled={!canEdit}
                        onChange={(e) => onUpdateStatus(inq.id, e.target.value)}
                        aria-label={`Status for inquiry from ${inq.full_name}`}
                      >
                        <option value="New">New</option>
                        <option value="Reviewed">Reviewed</option>
                        <option value="Replied">Replied</option>
                      </select>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 5 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => onSelectInquiry(inq)}>
                          <EyeIcon /> View
                        </button>
                        <a
                          href={inq.gmail_thread_url || inq.reply_gmail_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm"
                          style={{ padding: '0 10px' }}
                          title={`Open "${inq.subject}" thread in Gmail to reply`}
                          onClick={() => {
                            if (canEdit && inq.status === 'New') onUpdateStatus(inq.id, 'Replied');
                          }}
                        >
                          Reply Gmail <ExternalIcon />
                        </a>
                        {canDelete && (
                          <button
                            type="button"
                            className="btn btn-crimson btn-sm"
                            style={{ padding: '0 10px' }}
                            onClick={() => onDeleteInquiry(inq)}
                          >
                            <TrashIcon /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <AdminTablePagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          pageSize={pagination.pageSize}
          onPageChange={pagination.setCurrentPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </div>
    </>
  );
}
