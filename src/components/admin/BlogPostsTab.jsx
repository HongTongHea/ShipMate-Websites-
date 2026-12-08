import { BackupIcon, EditIcon, EyeIcon, RefreshIcon, SearchIcon, TrashIcon } from '../Icons';
import AdminTablePagination, { useTablePagination } from './AdminTablePagination';
import { BLOG_CATEGORY_OPTIONS, BLOG_CAT_MAP, prettifyCategorySlug } from './adminConstants';

export default function BlogPostsTab({
  isAdmin = false,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  posts,
  filteredPosts,
  categories = BLOG_CATEGORY_OPTIONS,
  categoryLabelMap = BLOG_CAT_MAP,
  postFilterCat,
  setPostFilterCat,
  postSearch,
  setPostSearch,
  loading,
  backingUpDb,
  onOpenCreatePost,
  onOpenCategories,
  onViewPost,
  onOpenEditPost,
  onDeletePost,
  onBackupDatabase,
  onRefresh,
}) {
  const pagination = useTablePagination(filteredPosts, 10);

  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Blog Posts</h1>
          <div className="adm-topbar-sub">
            Create, edit, and publish ShipMate blog articles
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {canCreate && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenCreatePost}>
              + Add Blog Post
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
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Blog Articles ({filteredPosts.length} of {posts.length})</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select className="form-control" style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }} value={postFilterCat} onChange={(e) => setPostFilterCat(e.target.value)} aria-label="Filter blog category">
              <option value="all">All Categories ({posts.length})</option>
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label} ({posts.filter((p) => p.category === c.value).length})
                </option>
              ))}
            </select>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                <SearchIcon size={14} />
              </span>
              <input className="form-control" type="search" placeholder="Search posts..." value={postSearch} onChange={(e) => setPostSearch(e.target.value)} style={{ height: 38, paddingLeft: 32, width: 220, fontSize: '0.84rem' }} />
            </div>
          </div>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Article</th>
                <th>Category</th>
                <th>Author &amp; Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 40 }} className="text-muted">
                    No blog posts match your search.
                  </td>
                </tr>
              ) : (
                pagination.pageItems.map((post, idx) => (
                  <tr key={post.id}>
                    <td className="mono text-muted">#{pagination.startIndex + idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="admin-thumb" style={{ width: 64, height: 46 }}>
                          <img src={post.img} alt={post.title} style={{ width: '100%', height: '100%', objectFit: post.imgContain ? 'contain' : 'cover' }} loading="lazy" />
                        </div>
                        <div style={{ maxWidth: 420 }}>
                          <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>{post.title}</strong>
                          <span className="text-muted" style={{ fontSize: '0.78rem', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {String(post.excerpt || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td><span className="search-badge">{post.categoryLabel || categoryLabelMap[post.category] || prettifyCategorySlug(post.category)}</span></td>
                    <td>
                      <strong style={{ color: 'var(--text-heading)', fontSize: '0.84rem', display: 'block' }}>{post.author}</strong>
                      <span className="mono text-muted" style={{ fontSize: '0.74rem' }}>{post.date}</span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => onViewPost(post)}>
                          <EyeIcon /> View
                        </button>
                        {canEdit && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => onOpenEditPost(post)}>
                            <EditIcon /> Edit
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="btn btn-crimson btn-sm" onClick={() => onDeletePost(post)}>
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
