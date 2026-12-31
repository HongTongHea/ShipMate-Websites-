import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EditIcon, ExternalIcon, EyeIcon, RefreshIcon, SearchIcon, TrashIcon } from '../Icons';
import AdminTablePagination, { useTablePagination } from './AdminTablePagination';
import {
  DEFAULT_TRAINING_SECTIONS,
  getTrainingPdfFilename,
  prettifyTrainingSectionSlug,
  resolveTrainingPdfUrl,
} from '../../data/trainingData';
import { apiUrl } from '../../utils/api';

export default function TrainingCoursesTab({
  canCreate = true,
  canEdit = true,
  canDelete = true,
  courses = [],
  filteredCourses = [],
  sections = DEFAULT_TRAINING_SECTIONS,
  sectionLabelMap = {},
  courseFilterCat = 'all',
  setCourseFilterCat,
  courseSearch = '',
  setCourseSearch,
  loading = false,
  onOpenCreateCourse,
  onOpenSections,
  onViewCourse,
  onOpenEditCourse,
  onDeleteCourse,
  onRefresh,
}) {
  const pagination = useTablePagination(filteredCourses, 10);
  const firstCourseId = filteredCourses[0]?.id ?? null;

  useEffect(() => {
    pagination.setCurrentPage(1);
  }, [firstCourseId, courseFilterCat, courseSearch]);

  const sectionList = Array.isArray(sections) && sections.length > 0 ? sections : DEFAULT_TRAINING_SECTIONS;

  return (
    <>
      <div className="adm-topbar">
        <div>
          <h1>Training Courses &amp; Syllabi</h1>
          <div className="adm-topbar-sub">
            Manage {courses.length} Course Syllabus PDFs across {sectionList.length}{' '}
            {sectionList.length === 1 ? 'Training Section' : 'Training Sections'} synced live to{' '}
            <Link to="/training" target="_blank" rel="noopener noreferrer" className="text-green" style={{ fontWeight: 600 }}>
              /training
            </Link>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {canCreate && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenCreateCourse}>
              + Add Course Syllabus
            </button>
          )}
          {(canCreate || canEdit || canDelete) && onOpenSections && (
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpenSections}>
              <EditIcon /> Manage Training Sections
            </button>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={onRefresh} disabled={loading}>
            <RefreshIcon spinning={loading} /> {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Section Filter Pills */}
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
            Training Sections ({sectionList.length})
          </strong>
          {(canCreate || canEdit || canDelete) && onOpenSections && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              onClick={onOpenSections}
            >
              + Insert / Update / Delete Sections
            </button>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={`filter-btn${courseFilterCat === 'all' ? ' active' : ''}`}
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            onClick={() => setCourseFilterCat('all')}
          >
            All Training Courses ({courses.length})
          </button>
          {sectionList.map((sec) => {
            const slug = sec.slug || sec.value;
            const count = courses.filter((c) => c.category === slug).length;
            return (
              <button
                key={slug}
                type="button"
                className={`filter-btn${courseFilterCat === slug ? ' active' : ''}`}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                onClick={() => setCourseFilterCat(slug)}
              >
                {sec.label} ({count})
              </button>
            );
          })}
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
              Course Syllabus Directory ({filteredCourses.length} of {courses.length})
            </h3>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              className="form-control"
              style={{ width: 'auto', height: 38, padding: '0 12px', fontSize: '0.84rem' }}
              value={courseFilterCat}
              onChange={(e) => setCourseFilterCat(e.target.value)}
              aria-label="Filter training section"
            >
              <option value="all">All Sections ({courses.length})</option>
              {sectionList.map((sec) => {
                const slug = sec.slug || sec.value;
                return (
                  <option key={slug} value={slug}>
                    {sec.label} ({courses.filter((c) => c.category === slug).length})
                  </option>
                );
              })}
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
                placeholder="Search course title or PDF..."
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                style={{ paddingLeft: 32, height: 38, width: 240, fontSize: '0.84rem' }}
              />
            </div>
          </div>
        </div>

        <div className="adm-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: 64 }}>#</th>
                <th>Course Title &amp; Badge</th>
                <th>Training Section</th>
                <th>Course Syllabus PDF</th>
                <th style={{ width: 80 }}>Order</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagination.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                    No training courses match your current filter.
                  </td>
                </tr>
              ) : (
                pagination.pageItems.map((course, idx) => {
                  const rowNum = pagination.startIndex + idx + 1;
                  const rawPdf = course.pdf_url || course.pdf || '';
                  const pdfHref = resolveTrainingPdfUrl(rawPdf, apiUrl);
                  const pdfFilename = getTrainingPdfFilename(rawPdf);
                  const isSafety = course.category === 'safety';
                  const sectionLabel =
                    sectionLabelMap[course.category] ||
                    prettifyTrainingSectionSlug(course.category);
                  return (
                    <tr key={course.id || course.title}>
                      <td className="mono text-muted" style={{ fontWeight: 600 }}>#{rowNum}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-heading)', lineHeight: 1.4 }}>
                          {course.title}
                        </div>
                        <div className="mono text-muted" style={{ fontSize: '0.72rem', marginTop: 2 }}>
                          {course.badge_label || 'COURSE SYLLABUS PDF'}
                        </div>
                      </td>
                      <td>
                        <span
                          className="adm-badge"
                          style={{
                            display: 'inline-block',
                            whiteSpace: 'nowrap',
                            background: isSafety ? 'rgba(22, 155, 80, 0.14)' : 'rgba(21, 49, 89, 0.12)',
                            color: isSafety ? 'var(--text-accent-green)' : 'var(--eyebrow-navy-text)',
                          }}
                        >
                          {sectionLabel}
                        </span>
                      </td>
                      <td>
                        {pdfHref ? (
                          <a
                            href={pdfHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                            title={`${pdfFilename} (${pdfHref})`}
                          >
                            View Full PDF <ExternalIcon size={12} />
                          </a>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="mono text-muted">{course.sort_order ?? 0}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 8 }}>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => onViewCourse(course)}>
                            <EyeIcon /> View
                          </button>
                          {canEdit && (
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => onOpenEditCourse(course)}>
                              <EditIcon /> Edit
                            </button>
                          )}
                          {canDelete && (
                            <button type="button" className="btn btn-crimson btn-sm" onClick={() => onDeleteCourse(course)}>
                              <TrashIcon /> Delete
                            </button>
                          )}
                        </div>
                      </td>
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
