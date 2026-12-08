import { useEffect, useMemo, useState } from 'react';

export function useTablePagination(items = [], defaultPageSize = 10) {
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [currentPage, setCurrentPage] = useState(1);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const pageItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex]
  );

  const handlePageSizeChange = (nextSize) => {
    setPageSize(Number(nextSize) || defaultPageSize);
    setCurrentPage(1);
  };

  return {
    pageItems,
    currentPage: safePage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    pageSize,
    setCurrentPage,
    setPageSize: handlePageSizeChange,
  };
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) pages.push('...');
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push('...');
  pages.push(totalPages);
  return pages;
}

export default function AdminTablePagination({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
}) {
  if (totalItems === 0) return null;

  const pageNumbers = buildPageNumbers(currentPage, totalPages);

  return (
    <div className="adm-pagination">
      <div className="adm-pagination-info">
        <span>
          Showing <strong>{startIndex + 1}</strong>&ndash;<strong>{endIndex}</strong> of{' '}
          <strong>{totalItems}</strong>
        </span>

        {onPageSizeChange && (
          <label className="adm-pagination-size">
            <span>Rows:</span>
            <select
              className="form-control"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="adm-pagination-controls" role="navigation" aria-label="Table pagination">
        <button
          type="button"
          className="btn btn-outline btn-sm adm-page-nav"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          &larr; Previous
        </button>

        <div className="adm-page-numbers">
          {pageNumbers.map((p, idx) =>
            p === '...' ? (
              <span key={`ellipsis-${idx}`} className="adm-page-ellipsis" aria-hidden="true">
                &hellip;
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={`adm-page-num${p === currentPage ? ' active' : ''}`}
                aria-current={p === currentPage ? 'page' : undefined}
                onClick={() => onPageChange(p)}
              >
                {p}
              </button>
            )
          )}
        </div>

        <span className="adm-page-mobile-status">
          Page {currentPage} / {totalPages}
        </span>

        <button
          type="button"
          className="btn btn-outline btn-sm adm-page-nav"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next &rarr;
        </button>
      </div>
    </div>
  );
}
