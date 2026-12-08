import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BackupIcon,
  EditIcon,
  ExternalIcon,
  RefreshIcon,
  SearchIcon,
  SectorIcon,
  TrashIcon,
} from '../Icons';
import AdminTablePagination, { useTablePagination } from './AdminTablePagination';
import { CLIENT_SECTOR_MAP, prettifyCategorySlug } from './adminConstants';

export default function ClientsTab({
  isAdmin = false,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  clients = [],
  filteredClients = [],
  sectorStats = [],
  clientFilterSector = 'all',
  setClientFilterSector,
  clientSearch = '',
  setClientSearch,
  loading = false,
  backingUpDb = false,
  onOpenCreateClient,
  onOpenIndustries,
  onOpenEditClient,
  onDeleteClient,
  onBackupDatabase,
  onRefresh,
}) {
  const totalIndustryCount = sectorStats.length;
  const pagination = useTablePagination(filteredClients, 10);
  const firstClientId = filteredClients[0]?.id ?? null;

  useEffect(() => {
    pagination.setCurrentPage(1);
  }, [firstClientId, clientFilterSector, clientSearch]);

  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Sample Client List</h1>
          <div className="adm-topbar-sub">
            5,000+ Clients Worldwide Since 1991 &mdash; {clients.length} featured clients across {totalIndustryCount} industries (synced to{' '}
            <Link to="/about#clients" target="_blank" rel="noopener noreferrer" className="text-green" style={{ fontWeight: 600 }}>
              /about#clients
            </Link>
            )
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {canCreate && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenCreateClient}>
              + Add Client
            </button>
          )}
          {(canCreate || canEdit || canDelete) && (
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpenIndustries}>
              <EditIcon /> Manage Industries
            </button>
          )}
          {/* {isAdmin && (
            <button type="button" className="btn btn-outline btn-sm" onClick={onBackupDatabase} disabled={backingUpDb}>
              <BackupIcon /> {backingUpDb ? 'Backing up...' : 'Backup Database'}
            </button>
          )} */}
          <button type="button" className="btn btn-outline btn-sm" onClick={onRefresh} disabled={loading}>
            <RefreshIcon spinning={loading} /> {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Industry Filter Bar (All Industries with Insert / Update / Delete management) */}
      <div className="adm-card" style={{ marginBottom: 18, padding: '14px 16px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 10,
          }}
        >
          <strong style={{ fontSize: '0.86rem', color: 'var(--text-heading)' }}>
            All Industries ({totalIndustryCount})
          </strong>
          {/* {(canCreate || canEdit || canDelete) && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              onClick={onOpenIndustries}
            >
              + Insert / Update / Delete Industries
            </button>
          )} */}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={`filter-btn${clientFilterSector === 'all' ? ' active' : ''}`}
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            onClick={() => setClientFilterSector('all')}
          >
            <SectorIcon id="all" size={14} />
            All Industries ({totalIndustryCount})
          </button>
          {sectorStats.map((sec) => (
            <button
              key={sec.value}
              type="button"
              className={`filter-btn${clientFilterSector === sec.value ? ' active' : ''}`}
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => setClientFilterSector(sec.value)}
            >
              <SectorIcon id={sec.value} size={14} />
              {sec.label} ({sec.count})
            </button>
          ))}
        </div>
      </div>

      <div className="admin-table-wrap">
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
              Client Roster ({filteredClients.length} of {clients.length})
            </h3>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              className="form-control"
              style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }}
              value={clientFilterSector}
              onChange={(e) => setClientFilterSector(e.target.value)}
              aria-label="Filter industry"
            >
              <option value="all">All Industries ({clients.length})</option>
              {sectorStats.map((sec) => (
                <option key={sec.value} value={sec.value}>
                  {sec.label} ({sec.count})
                </option>
              ))}
            </select>
            <div style={{ position: 'relative' }}>
              <span
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  display: 'inline-flex',
                }}
              >
                <SearchIcon size={14} />
              </span>
              <input
                className="form-control"
                type="search"
                placeholder="Search clients or industry..."
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                style={{ height: 38, paddingLeft: 32, width: 230, fontSize: '0.84rem' }}
              />
            </div>
          </div>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Client / Organization</th>
                <th>Industry</th>
                <th>Order</th>
                <th>Website</th>
                {(canEdit || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={canEdit || canDelete ? 6 : 5} style={{ textAlign: 'center', padding: 40 }} className="text-muted">
                    No clients match your search or industry filter.
                  </td>
                </tr>
              ) : (
                pagination.pageItems.map((item, idx) => {
                  const sectorLabel =
                    item.sector_label || CLIENT_SECTOR_MAP[item.sector_id] || prettifyCategorySlug(item.sector_id);
                  return (
                    <tr key={item.id}>
                      <td className="mono text-muted">#{pagination.startIndex + idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                          <span
                            className="sector-icon-badge"
                            style={{ width: 34, height: 34, flexShrink: 0 }}
                            aria-hidden="true"
                          >
                            <SectorIcon id={item.sector_id} size={17} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>
                              {item.name}
                            </strong>
                            {item.website_url && (
                              <span
                                className="mono text-muted"
                                style={{
                                  fontSize: '0.73rem',
                                  display: 'block',
                                  maxWidth: 320,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {item.website_url}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="search-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <SectorIcon id={item.sector_id} size={13} />
                          {sectorLabel}
                        </span>
                      </td>
                      <td className="mono text-muted">{item.sort_order ?? 0}</td>
                      <td>
                        {item.website_url ? (
                          <a
                            href={item.website_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-green"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600, fontSize: '0.84rem' }}
                          >
                            Visit <ExternalIcon />
                          </a>
                        ) : (
                          <span className="text-muted" style={{ fontSize: '0.82rem' }}>&mdash;</span>
                        )}
                      </td>
                      {(canEdit || canDelete) && (
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: 8 }}>
                            {canEdit && (
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => onOpenEditClient(item)}>
                                <EditIcon /> Edit
                              </button>
                            )}
                            {canDelete && (
                              <button type="button" className="btn btn-crimson btn-sm" onClick={() => onDeleteClient(item)}>
                                <TrashIcon /> Delete
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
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
