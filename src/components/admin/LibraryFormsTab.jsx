import { BackupIcon, EditIcon, ExternalIcon, EyeIcon, RefreshIcon, SearchIcon, TrashIcon } from '../Icons';
import AdminTablePagination, { useTablePagination } from './AdminTablePagination';
import { CATEGORY_LABEL_MAP, prettifyCategorySlug } from './adminConstants';

export default function LibraryFormsTab({
  isAdmin = false,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  forms,
  filteredForms,
  categoryStats,
  categoryLabelMap = CATEGORY_LABEL_MAP,
  formFilterCat,
  setFormFilterCat,
  formSearch,
  setFormSearch,
  loading,
  backingUpDb,
  onOpenCreateForm,
  onOpenCategories,
  onViewForm,
  onOpenEditForm,
  onDeleteForm,
  onBackupDatabase,
  onRefresh,
}) {
  const pagination = useTablePagination(filteredForms, 10);

  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Library Forms</h1>
          <div className="adm-topbar-sub">
            Manage sample shipping documents &amp; downloadable PDFs
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {canCreate && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenCreateForm}>
              + Add Sample Form
            </button>
          )}
          {(canCreate || canDelete) && (
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpenCategories}>
              + Category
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

      <div className="admin-table-wrap">
        <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Sample Documents ({filteredForms.length} of {forms.length})</h3>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select className="form-control" style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }} value={formFilterCat} onChange={(e) => setFormFilterCat(e.target.value)} aria-label="Filter category">
              <option value="all">All Categories ({forms.length})</option>
              {categoryStats.map((c) => <option key={c.value} value={c.value}>{c.label} ({c.count})</option>)}
            </select>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                <SearchIcon size={14} />
              </span>
              <input className="form-control" type="search" placeholder="Search forms..." value={formSearch} onChange={(e) => setFormSearch(e.target.value)} style={{ height: 38, paddingLeft: 32, width: 220, fontSize: '0.84rem' }} />
            </div>
          </div>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Document</th>
                <th>Category</th>
                <th>Order</th>
                <th>PDF</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredForms.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 40 }} className="text-muted">
                    No sample documents match your search.
                  </td>
                </tr>
              ) : (
                pagination.pageItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="mono text-muted">#{pagination.startIndex + idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="admin-thumb"><img src={item.src} alt={item.title} loading="lazy" /></div>
                        <div>
                          <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>{item.title}</strong>
                          <span className="mono text-muted" style={{ fontSize: '0.75rem' }}>{item.meta}</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="search-badge">{categoryLabelMap[item.category] || prettifyCategorySlug(item.category)}</span></td>
                    <td className="mono text-muted">{item.sort_order}</td>
                    <td>
                      <a href={item.pdf} target="_blank" rel="noopener noreferrer" className="text-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600, fontSize: '0.84rem' }}>
                        PDF <ExternalIcon />
                      </a>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => onViewForm(item)}>
                          <EyeIcon /> View
                        </button>
                        {canEdit && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => onOpenEditForm(item)}>
                            <EditIcon /> Edit
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="btn btn-crimson btn-sm" onClick={() => onDeleteForm(item)}>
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
