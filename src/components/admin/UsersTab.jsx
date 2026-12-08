import { EditIcon, SearchIcon, TrashIcon } from '../Icons';
import AdminTablePagination, { useTablePagination } from './AdminTablePagination';
import { formatDate, getInitials, resolveUserPermissions } from './adminConstants';

export default function UsersTab({
  isAdmin = false,
  users,
  filteredUsers,
  userRoleFilter,
  setUserRoleFilter,
  userSearch,
  setUserSearch,
  onOpenCreateUser,
  onOpenEditUser,
  onDeleteUser,
}) {
  const pagination = useTablePagination(filteredUsers, 10);

  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Users</h1>
          <div className="adm-topbar-sub">
            Manage administrator, editor, and viewer accounts &amp; permissions
          </div>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenCreateUser}>
              + Add User
            </button>
          </div>
        )}
      </div>

      <div className="admin-table-wrap">
        <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Registered Users ({filteredUsers.length} of {users.length})</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select className="form-control" style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }} value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)} aria-label="Filter role">
              <option value="all">All Roles ({users.length})</option>
              <option value="Admin">Admin</option>
              <option value="Editor">Editor</option>
              <option value="Viewer">Viewer</option>
            </select>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                <SearchIcon size={14} />
              </span>
              <input className="form-control" type="search" placeholder="Search users..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} style={{ height: 38, paddingLeft: 32, width: 220, fontSize: '0.84rem' }} />
            </div>
          </div>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>User</th>
                <th>Role</th>
                <th>Permissions</th>
                <th>Status</th>
                <th>Last Login</th>
                {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {pagination.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} style={{ textAlign: 'center', padding: 40 }} className="text-muted">
                    No users match your search.
                  </td>
                </tr>
              ) : (
                pagination.pageItems.map((u, idx) => {
                  const perms = resolveUserPermissions(u);
                  const permTags =
                    u.role === 'Admin'
                      ? ['Full Access']
                      : [
                          perms.create ? 'Create' : null,
                          perms.edit ? 'Edit' : null,
                          perms.delete ? 'Delete' : null,
                        ].filter(Boolean);
                  return (
                    <tr key={u.id}>
                      <td className="mono text-muted">#{pagination.startIndex + idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="adm-user-avatar" style={{ background: 'var(--navy-800)', width: 36, height: 36, fontSize: '0.78rem' }}>
                          {getInitials(u.full_name)}
                        </div>
                        <div>
                          <strong style={{ color: 'var(--text-heading)', display: 'block', fontSize: '0.92rem' }}>{u.full_name}</strong>
                          <span className="mono text-muted" style={{ fontSize: '0.75rem' }}>@{u.username} &bull; {u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="adm-pill role-pill">{u.role}</span></td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {permTags.length === 0 ? (
                          <span className="adm-pill inactive-pill">View Only</span>
                        ) : (
                          permTags.map((tag) => (
                            <span
                              key={tag}
                              className={`adm-pill ${tag === 'Delete' ? 'inactive-pill' : 'active-pill'}`}
                              style={{ fontSize: '0.72rem' }}
                            >
                              {tag}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`adm-pill ${u.status === 'Active' ? 'active-pill' : 'inactive-pill'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="mono text-muted" style={{ fontSize: '0.78rem' }}>{formatDate(u.last_login_at)}</td>
                    {isAdmin && (
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 8 }}>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => onOpenEditUser(u)}>
                            <EditIcon /> Edit
                          </button>
                          <button type="button" className="btn btn-crimson btn-sm" onClick={() => onDeleteUser(u)}>
                            <TrashIcon /> Delete
                          </button>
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
