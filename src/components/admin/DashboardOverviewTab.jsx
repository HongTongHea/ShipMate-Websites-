import { ExternalIcon } from '../Icons';
import CategoryCurveChart from './CategoryCurveChart';
import { CATEGORY_LABEL_MAP, prettifyCategorySlug } from './adminConstants';

export default function DashboardOverviewTab({
  canCreate = true,
  clients = [],
  industriesCount = 0,
  forms,
  posts,
  inquiries,
  users,
  rangePill,
  setRangePill,
  activeUsersCount,
  newInquiriesCount,
  chartData,
  rankedCategories,
  categoryLabelMap = CATEGORY_LABEL_MAP,
  roleStats,
  onOpenCreateFormModal,
  onSelectTab,
}) {
  const rangeLabel =
    rangePill === '7d' ? 'Last 7 days' : rangePill === '30d' ? 'Last 30 days' : 'All time';

  const chartSubtitle =
    rangePill === '7d'
      ? `Documents added or updated per day (${rangeLabel} • ${forms.length} ${forms.length === 1 ? 'form' : 'forms'})`
      : rangePill === '30d'
        ? `Documents added or updated in 5-day intervals (${rangeLabel} • ${forms.length} ${forms.length === 1 ? 'form' : 'forms'})`
        : `Active sample documents & PDFs by transport mode (${rangeLabel} • ${forms.length} ${forms.length === 1 ? 'form' : 'forms'})`;

  const recentForms = [...forms]
    .sort((a, b) => Number(b.id) - Number(a.id))
    .slice(0, 5);

  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Dashboard</h1>
          <div className="adm-topbar-sub">
            {clients.length} Clients &bull; {forms.length} Library Forms &bull; {posts.length} Blog Posts &bull; {inquiries.length} Inquiries &bull; {users.length} Users
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="adm-segmented" role="tablist" aria-label="View scope">
            {[['7d', '7 days'], ['30d', '30 days'], ['all', 'All time']].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={rangePill === k}
                className={rangePill === k ? 'active' : ''}
                onClick={() => setRangePill(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="adm-kpi-grid">
        <div className="adm-card">
          <div className="adm-kpi-head">
            <span>Client List</span>
            <span className="adm-kpi-icon">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21h18" /><path d="M5 21V7l8-4v18" /><path d="M19 21V11l-6-4" /><path d="M9 9h1" /><path d="M9 13h1" /><path d="M9 17h1" /></svg>
            </span>
          </div>
          <div className="adm-kpi-value">{clients.length}</div>
          <div className="adm-kpi-sub"><span className="adm-trend-up">{industriesCount} Industries</span> synced to /about</div>
        </div>

        <div className="adm-card">
          <div className="adm-kpi-head">
            <span>Library Documents</span>
            <span className="adm-kpi-icon">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
            </span>
          </div>
          <div className="adm-kpi-value">{forms.length}</div>
          <div className="adm-kpi-sub"><span className="adm-trend-up">&#8599; Live</span> synced to /library</div>
        </div>

        <div className="adm-card">
          <div className="adm-kpi-head">
            <span>Registered Users</span>
            <span className="adm-kpi-icon">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
            </span>
          </div>
          <div className="adm-kpi-value">{users.length}</div>
          <div className="adm-kpi-sub"><span className="adm-trend-up">{activeUsersCount} Active</span> portal accounts</div>
        </div>

        <div className="adm-card">
          <div className="adm-kpi-head">
            <span>Blog Posts</span>
            <span className="adm-kpi-icon">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
            </span>
          </div>
          <div className="adm-kpi-value">{posts.length}</div>
          <div className="adm-kpi-sub"><span className="adm-trend-up">&#8599; Live</span> synced to /blog</div>
        </div>

        <div className="adm-card">
          <div className="adm-kpi-head">
            <span>Email Inquiries</span>
            <span className="adm-kpi-icon">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
            </span>
          </div>
          <div className="adm-kpi-value">{inquiries.length}</div>
          <div className="adm-kpi-sub"><span className="adm-trend-up">{newInquiriesCount} New</span> in email inbox</div>
        </div>
      </div>

      <div className="adm-mid-grid">
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Library Forms Distribution</h3>
              <p>{chartSubtitle}</p>
            </div>
            {canCreate && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenCreateFormModal}>
                + Add Form
              </button>
            )}
          </div>
          <CategoryCurveChart data={chartData} />
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Top Categories</h3>
              <p>By stored PDF forms ({rangeLabel})</p>
            </div>
          </div>
          <div className="adm-rank-list">
            {rankedCategories.slice(0, 5).map((cat, idx) => {
              const max = Math.max(1, rankedCategories[0]?.count || 1);
              const pct = Math.round((cat.count / max) * 100);
              return (
                <div key={cat.value}>
                  <div className="adm-rank-row-top">
                    <span><span className="text-muted" style={{ marginRight: 6 }}>{idx + 1}</span><strong>{cat.label}</strong></span>
                    <span className="mono" style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{cat.count} forms</span>
                  </div>
                  <div className="adm-rank-bar-track">
                    <div className="adm-rank-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="adm-bottom-grid">
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>User Roles</h3>
              <p>Share of accounts by role</p>
            </div>
            <button
              type="button"
              className="text-green"
              style={{ background: 'none', border: 'none', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}
              onClick={() => onSelectTab('users')}
            >
              Manage
            </button>
          </div>
          <div className="adm-rank-list">
            {roleStats.map((r) => (
              <div key={r.role}>
                <div className="adm-rank-row-top">
                  <strong>{r.role}</strong>
                  <span className="mono text-muted" style={{ fontSize: '0.8rem' }}>{r.count} users &bull; {r.pct}%</span>
                </div>
                <div className="adm-rank-bar-track">
                  <div className="adm-rank-bar-fill dark-fill" style={{ width: `${r.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '20px 22px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ margin: '0 0 2px', fontSize: '1.02rem' }}>Recent Library Documents</h3>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.8rem' }}>Latest compliance library documents</p>
            </div>
            <button
              type="button"
              className="text-green"
              style={{ background: 'none', border: 'none', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
              onClick={() => onSelectTab('library')}
            >
              View all
            </button>
          </div>
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Document</th>
                  <th>Category</th>
                  <th>PDF</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentForms.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 28 }} className="text-muted">
                      No library documents updated in {rangeLabel.toLowerCase()}.
                    </td>
                  </tr>
                ) : (
                  recentForms.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="mono text-muted">#{idx + 1}</td>
                      <td>
                        <strong style={{ color: 'var(--text-heading)', fontSize: '0.88rem', display: 'block' }}>{item.title}</strong>
                        <span className="mono text-muted" style={{ fontSize: '0.74rem' }}>{item.meta}</span>
                      </td>
                      <td><span className="search-badge">{categoryLabelMap[item.category] || prettifyCategorySlug(item.category)}</span></td>
                      <td>
                        <a href={item.pdf} target="_blank" rel="noopener noreferrer" className="text-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, fontSize: '0.82rem' }}>
                          PDF <ExternalIcon />
                        </a>
                      </td>
                      <td><span className="adm-pill active-pill">Published</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
