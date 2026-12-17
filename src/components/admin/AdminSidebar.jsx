import { Link } from 'react-router-dom';
import { IMAGES } from '../../data/shipmateData';
import { getInitials } from './adminConstants';

export default function AdminSidebar({
  activeTab,
  setActiveTab,
  mobileNavOpen,
  setMobileNavOpen,
  formsCount,
  trainingCoursesCount = 0,
  postsCount,
  clientsCount = 0,
  inquiriesCount,
  usersCount,
  currentUser,
  handleLogout,
  loggingOut,
}) {
  const selectTab = (tab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  return (
    <aside className={`adm-sidebar${mobileNavOpen ? ' mobile-open' : ''}`}>
      <div className="adm-brand">
        <img className="adm-brand-logo" src={IMAGES.logo} alt="ShipMate" />
      </div>

      <div className="adm-menu-label">Menu</div>
      <nav className="adm-nav" aria-label="Admin Navigation">
        <button
          type="button"
          className={`adm-nav-btn${activeTab === 'dashboard' ? ' active' : ''}`}
          onClick={() => selectTab('dashboard')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></svg>
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          className={`adm-nav-btn${activeTab === 'library' ? ' active' : ''}`}
          onClick={() => selectTab('library')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
          <span>Library Forms</span>
          <span className="adm-nav-badge">{formsCount}</span>
        </button>

        <button
          type="button"
          className={`adm-nav-btn${activeTab === 'training' ? ' active' : ''}`}
          onClick={() => selectTab('training')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>
          <span>Training Courses</span>
          <span className="adm-nav-badge">{trainingCoursesCount}</span>
        </button>

        <button
          type="button"
          className={`adm-nav-btn${activeTab === 'blog' ? ' active' : ''}`}
          onClick={() => selectTab('blog')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
          <span>Blog Posts</span>
          <span className="adm-nav-badge">{postsCount}</span>
        </button>

        <button
          type="button"
          className={`adm-nav-btn${activeTab === 'clients' ? ' active' : ''}`}
          onClick={() => selectTab('clients')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21h18" /><path d="M5 21V7l8-4v18" /><path d="M19 21V11l-6-4" /><path d="M9 9h1" /><path d="M9 13h1" /><path d="M9 17h1" /></svg>
          <span>Client List</span>
          <span className="adm-nav-badge">{clientsCount}</span>
        </button>

        <button
          type="button"
          className={`adm-nav-btn${activeTab === 'inquiries' ? ' active' : ''}`}
          onClick={() => selectTab('inquiries')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
          <span>Email Inquiries</span>
          <span className="adm-nav-badge">{inquiriesCount}</span>
        </button>

        <button
          type="button"
          className={`adm-nav-btn${activeTab === 'users' ? ' active' : ''}`}
          onClick={() => selectTab('users')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
          <span>Users</span>
          <span className="adm-nav-badge">{usersCount}</span>
        </button>

        <button
          type="button"
          className={`adm-nav-btn${activeTab === 'settings' ? ' active' : ''}`}
          onClick={() => selectTab('settings')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
          <span>Settings</span>
        </button>

        <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '10px 6px' }} />

        <Link className="adm-nav-btn" to="/library" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
          <span>Public Library</span>
        </Link>

        <Link className="adm-nav-btn" to="/blog" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
          <span>Public Blog</span>
        </Link>

        <Link className="adm-nav-btn" to="/about#clients" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
          <span>Public Clients</span>
        </Link>

        <Link className="adm-nav-btn" to="/training" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
          <span>Public Training</span>
        </Link>
      </nav>

      <div className="adm-user-card">
        <div className="adm-user-avatar">{getInitials(currentUser.full_name)}</div>
        <div className="adm-user-info">
          <strong>{currentUser.full_name}</strong>
          <span>{currentUser.role}</span>
        </div>
        <button type="button" className="adm-logout-btn" onClick={handleLogout} disabled={loggingOut} title="Sign out" aria-label="Sign out">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
        </button>
      </div>
    </aside>
  );
}
