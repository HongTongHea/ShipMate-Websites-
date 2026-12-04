import { CancelIcon, SaveIcon } from '../Icons';
import { defaultPermissionsForRole } from './adminConstants';

export default function UserModal({
  open,
  editingUserId,
  userState,
  setUserState,
  savingUser,
  onClose,
  onSubmit,
}) {
  const perms = userState.permissions || defaultPermissionsForRole(userState.role);
  const isAdminRole = userState.role === 'Admin';

  const handleRoleChange = (nextRole) => {
    setUserState({
      ...userState,
      role: nextRole,
      permissions: defaultPermissionsForRole(nextRole),
    });
  };

  const togglePerm = (key) => {
    if (isAdminRole) return;
    setUserState({
      ...userState,
      permissions: {
        ...perms,
        [key]: !perms[key],
      },
    });
  };

  return (
    <div
      className={`modal-backdrop${open ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={editingUserId ? 'Edit Staff User' : 'Add New User'}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {open && (
        <div className="modal-dialog">
          <div className="modal-head">
            <div>
              <span className="mono text-green" style={{ fontSize: '0.74rem', display: 'block', marginBottom: 2 }}>
                {editingUserId ? `EDIT USER #${editingUserId}` : 'NEW USER ACCOUNT'}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                {editingUserId ? 'Edit Staff User' : 'Add New User'}
              </h3>
            </div>
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
              &times;
            </button>
          </div>

          <div className="modal-body">
            <form onSubmit={onSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="m-u-name">Full Name *</label>
                <input
                  id="m-u-name"
                  className="form-control"
                  type="text"
                  required
                  placeholder="e.g. Laurie Farley"
                  value={userState.full_name}
                  onChange={(e) => setUserState({ ...userState, full_name: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="m-u-user">Username *</label>
                  <input
                    id="m-u-user"
                    className="form-control"
                    type="text"
                    required
                    placeholder="laurie"
                    value={userState.username}
                    onChange={(e) => setUserState({ ...userState, username: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="m-u-email">Email *</label>
                  <input
                    id="m-u-email"
                    className="form-control"
                    type="email"
                    required
                    placeholder="laurie@shipmate.com"
                    value={userState.email}
                    onChange={(e) => setUserState({ ...userState, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="m-u-pass">
                  {editingUserId ? 'New Password (leave blank to keep current)' : 'Password *'}
                </label>
                <input
                  id="m-u-pass"
                  className="form-control"
                  type="password"
                  required={!editingUserId}
                  minLength={4}
                  placeholder={editingUserId ? '••••••••' : 'Min 4 characters'}
                  value={userState.password}
                  onChange={(e) => setUserState({ ...userState, password: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="m-u-role">Role</label>
                  <select id="m-u-role" className="form-control" value={userState.role} onChange={(e) => handleRoleChange(e.target.value)}>
                    <option value="Admin">Admin</option>
                    <option value="Editor">Editor</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="m-u-status">Status</label>
                  <select id="m-u-status" className="form-control" value={userState.status} onChange={(e) => setUserState({ ...userState, status: e.target.value })}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginTop: 4 }}>
                <label className="form-label" style={{ marginBottom: 8 }}>
                  Role Permissions (Library Forms, Blog Posts, Categories &amp; Inquiries)
                </label>
                {isAdminRole ? (
                  <div className="card-subtle-tile" style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    <strong style={{ color: 'var(--text-heading)' }}>Admin</strong> accounts always have full{' '}
                    <strong>Create</strong>, <strong>Edit</strong>, <strong>Delete</strong>, Email API, and Database Backup permissions.
                  </div>
                ) : (
                  <div
                    className="card-subtle-tile"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: 10,
                      padding: '12px 14px',
                    }}
                  >
                    {[
                      ['create', 'Create', 'Add new items'],
                      ['edit', 'Edit', 'Modify items'],
                      ['delete', 'Delete', 'Remove items'],
                    ].map(([key, title, desc]) => (
                      <label
                        key={key}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 8,
                          cursor: 'pointer',
                          fontSize: '0.84rem',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(perms[key])}
                          onChange={() => togglePerm(key)}
                          style={{ marginTop: 3, accentColor: 'var(--green-600)' }}
                        />
                        <span>
                          <strong style={{ display: 'block', color: 'var(--text-heading)' }}>{title}</strong>
                          <span className="text-muted" style={{ fontSize: '0.73rem' }}>{desc}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" className="btn btn-outline" onClick={onClose}>
                  <CancelIcon /> Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingUser}>
                  <SaveIcon /> {savingUser ? 'Saving...' : editingUserId ? 'Save User Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
