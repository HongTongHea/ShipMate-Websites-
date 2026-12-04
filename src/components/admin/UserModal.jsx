import { CancelIcon, SaveIcon } from '../Icons';

export default function UserModal({
  open,
  editingUserId,
  userState,
  setUserState,
  savingUser,
  onClose,
  onSubmit,
}) {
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
                  <select id="m-u-role" className="form-control" value={userState.role} onChange={(e) => setUserState({ ...userState, role: e.target.value })}>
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
